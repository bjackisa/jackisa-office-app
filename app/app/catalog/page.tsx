'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Globe,
  Smartphone,
  Sofa,
  GraduationCap,
  ShoppingBag,
  Briefcase,
  Boxes,
  Layers,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'
import { generateSku } from '@/lib/finance/sku'
import { PageHeader } from '@/components/product/page-header'
import { MetricCard } from '@/components/product/metric-card'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { BlurDialog, Field, SectionTitle } from '@/components/finance/primitives'
import { WizardSteps } from '@/components/finance/wizard'
import type { CatalogItem, CatalogKind, CatalogPreset, CatalogVariant } from '@/lib/finance/types'

interface VariantDraft {
  key: string
  name: string
  unit_price: string
  cost_price: string
  duration_months: string
  is_default: boolean
}

interface ItemForm {
  name: string
  category: string
  kind: CatalogKind
  unit: string
  sku: string
  unit_price: string
  cost_price: string
  cost_currency: string
  markup_percent: string
  tax_inclusive: boolean
  is_active: boolean
  description: string
  variants: VariantDraft[]
}

const blankVariant = (): VariantDraft => ({
  key: Math.random().toString(36).slice(2),
  name: '',
  unit_price: '',
  cost_price: '',
  duration_months: '',
  is_default: false,
})

const blankItem = (): ItemForm => ({
  name: '',
  category: '',
  kind: 'service',
  unit: 'unit',
  sku: '',
  unit_price: '',
  cost_price: '',
  cost_currency: 'UGX',
  markup_percent: '0',
  tax_inclusive: true,
  is_active: true,
  description: '',
  variants: [],
})

const PRESET_ICONS: Record<string, React.ReactNode> = {
  Globe: <Globe className="w-5 h-5" />,
  Smartphone: <Smartphone className="w-5 h-5" />,
  Sofa: <Sofa className="w-5 h-5" />,
  GraduationCap: <GraduationCap className="w-5 h-5" />,
  ShoppingBag: <ShoppingBag className="w-5 h-5" />,
  Briefcase: <Briefcase className="w-5 h-5" />,
}

export default function CatalogPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [currency, setCurrency] = useState('UGX')
  const [companyName, setCompanyName] = useState('')
  const [items, setItems] = useState<CatalogItem[]>([])
  const [variants, setVariants] = useState<CatalogVariant[]>([])
  const [presets, setPresets] = useState<CatalogPreset[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [kindFilter, setKindFilter] = useState('')
  const [itemDialog, setItemDialog] = useState(false)
  const [presetDialog, setPresetDialog] = useState(false)
  const [editing, setEditing] = useState<CatalogItem | null>(null)
  const [form, setForm] = useState<ItemForm>(blankItem)
  const [saving, setSaving] = useState(false)
  const [step, setStep] = useState(0)
  const [applying, setApplying] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const ctx = await getSessionContext()
    if (!ctx?.companyId) {
      setLoading(false)
      return
    }
    setCompanyId(ctx.companyId)
    setUserId(ctx.userId)

    const [companyRes, itemsRes, variantsRes, presetsRes] = await Promise.all([
      supabase.from('companies').select('currency, name').eq('id', ctx.companyId).maybeSingle(),
      supabase.from('catalog_items').select('*').eq('company_id', ctx.companyId).order('sort_order').order('name'),
      supabase.from('catalog_item_variants').select('*').eq('company_id', ctx.companyId).order('sort_order'),
      supabase.from('catalog_presets').select('*').eq('is_system', true).order('sort_order'),
    ])

    setCurrency(String(companyRes.data?.currency || 'UGX'))
    setCompanyName(String(companyRes.data?.name || ''))
    setItems((itemsRes.data || []) as CatalogItem[])
    setVariants((variantsRes.data || []) as CatalogVariant[])
    setPresets((presetsRes.data || []) as CatalogPreset[])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openNew = () => {
    setStep(0)
    setEditing(null)
    setForm({
      ...blankItem(),
      sku: generateSku({ companyName, category: '', name: '', kind: 'service' }),
    })
    setError(null)
    setItemDialog(true)
  }

  const regenerateSku = () =>
    setForm((current) => ({
      ...current,
      sku: generateSku({ companyName, category: current.category, name: current.name, kind: current.kind }),
    }))

  const openEdit = (item: CatalogItem) => {
    setStep(0)
    setEditing(item)
    setForm({
      name: item.name,
      category: item.category || '',
      kind: item.kind || (item.is_service ? 'service' : 'product'),
      unit: item.unit || 'unit',
      sku: item.sku || generateSku({ companyName, category: item.category, name: item.name, kind: item.kind }),
      unit_price: String(item.unit_price ?? ''),
      cost_price: String(item.cost_price ?? ''),
      cost_currency: item.cost_currency || 'UGX',
      markup_percent: String(item.markup_percent ?? 0),
      tax_inclusive: item.tax_inclusive !== false,
      is_active: item.is_active !== false,
      description: item.description || '',
      variants: variants
        .filter((variant) => variant.item_id === item.id)
        .map((variant) => ({
          key: variant.id,
          name: variant.name,
          unit_price: String(variant.unit_price ?? ''),
          cost_price: String(variant.cost_price ?? ''),
          duration_months: variant.duration_months ? String(variant.duration_months) : '',
          is_default: variant.is_default,
        })),
    })
    setError(null)
    setItemDialog(true)
  }

  const setVariant = (key: string, patch: Partial<VariantDraft>) =>
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant) => (variant.key === key ? { ...variant, ...patch } : variant)),
    }))

  const STEPS = ['Item', 'Price', 'Options']

  const nextStep = () => {
    setError(null)
    if (step === 0) {
      if (!form.name.trim()) {
        setError('Add a name')
        return
      }
      setStep(1)
      return
    }
    if (step === 1) {
      if (!(Number(form.unit_price) > 0)) {
        setError('Add a price')
        return
      }
      setStep(2)
    }
  }

  const saveItem = async () => {
    if (!companyId || !form.name.trim()) {
      setError('Add a name')
      return
    }
    setSaving(true)
    setError(null)

    let sku = form.sku.trim() || generateSku({ companyName, category: form.category, name: form.name, kind: form.kind })
    const { data: skuClash } = await supabase
      .from('catalog_items')
      .select('id')
      .eq('company_id', companyId)
      .ilike('sku', sku)
      .maybeSingle()
    if (skuClash && skuClash.id !== editing?.id) {
      sku = generateSku({ companyName, category: form.category, name: form.name, kind: form.kind })
    }

    const payload = {
      company_id: companyId,
      name: form.name.trim(),
      category: form.category.trim() || null,
      kind: form.kind,
      is_service: form.kind === 'service',
      unit: form.unit.trim() || 'unit',
      sku,
      unit_price: Number(form.unit_price || 0),
      cost_price: Number(form.cost_price || 0),
      cost_currency: form.cost_currency,
      markup_percent: Number(form.markup_percent || 0),
      tax_inclusive: form.tax_inclusive,
      is_active: form.is_active,
      description: form.description.trim() || null,
      updated_at: new Date().toISOString(),
    }

    const query = editing
      ? supabase.from('catalog_items').update(payload).eq('id', editing.id)
      : supabase.from('catalog_items').insert({ ...payload, created_by: userId })

    const { data, error: saveError } = await query.select('id').maybeSingle()
    if (saveError) {
      setSaving(false)
      setError(saveError.message)
      return
    }

    const itemId = data?.id || editing?.id
    if (itemId) {
      await supabase.from('catalog_item_variants').delete().eq('item_id', itemId)
      const rows = form.variants
        .filter((variant) => variant.name.trim())
        .map((variant, index) => ({
          company_id: companyId,
          item_id: itemId,
          name: variant.name.trim(),
          unit_price: Number(variant.unit_price || 0),
          cost_price: Number(variant.cost_price || 0),
          cost_currency: form.cost_currency,
          markup_percent: Number(form.markup_percent || 0),
          duration_months: variant.duration_months ? Number(variant.duration_months) : null,
          is_default: variant.is_default,
          sort_order: index * 10,
        }))
      if (rows.length) {
        const { error: variantError } = await supabase.from('catalog_item_variants').insert(rows)
        if (variantError) {
          setSaving(false)
          setError(variantError.message)
          return
        }
      }
    }

    setSaving(false)
    setItemDialog(false)
    await load()
  }

  const removeItem = async (item: CatalogItem) => {
    if (!window.confirm(`Delete ${item.name}?`)) return
    await supabase.from('catalog_items').delete().eq('id', item.id)
    await load()
  }

  const applyPreset = async (preset: CatalogPreset) => {
    if (!companyId) return
    setApplying(preset.key)
    const { error: applyError } = await supabase.rpc('jo_apply_catalog_preset', {
      p_company_id: companyId,
      p_preset_key: preset.key,
      p_user_id: userId,
    })
    setApplying(null)
    if (applyError) {
      setError(applyError.message)
      return
    }
    setPresetDialog(false)
    await load()
  }

  const variantsFor = (itemId: string) => variants.filter((variant) => variant.item_id === itemId)

  const priceLabel = (item: CatalogItem) => {
    const options = variantsFor(item.id)
    if (!options.length) return formatMoney(item.unit_price, currency)
    const lowest = Math.min(...options.map((variant) => Number(variant.unit_price || 0)))
    return `from ${formatMoney(lowest, currency)}`
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return items.filter((item) => {
      const matchQuery =
        !query ||
        [item.name, item.category, item.sku].filter(Boolean).some((value) =>
          String(value).toLowerCase().includes(query)
        )
      const matchKind = !kindFilter || item.kind === kindFilter
      return matchQuery && matchKind
    })
  }, [items, search, kindFilter])

  const totals = useMemo(
    () => ({
      items: items.length,
      services: items.filter((item) => item.kind === 'service').length,
      products: items.filter((item) => item.kind === 'product').length,
      variants: variants.length,
    }),
    [items, variants]
  )

  const actions = (item: CatalogItem) => (
    <div className="flex items-center justify-end gap-0.5">
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(item)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => removeItem(item)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
    </div>
  )

  const columns: DataTableColumn<CatalogItem>[] = [
    {
      key: 'item',
      header: 'Item',
      cell: (item) => (
        <button className="text-left" onClick={() => openEdit(item)}>
          <span className="text-[12px] font-medium text-foreground">{item.name}</span>
          <span className="block text-[11px] text-muted-foreground">{item.unit || 'unit'}</span>
        </button>
      ),
    },
    { key: 'sku', header: 'SKU', cell: (item) => <span className="font-mono text-[11px] text-muted-foreground">{item.sku || '-'}</span> },
    { key: 'category', header: 'Category', cell: (item) => <span className="text-[12px] text-muted-foreground">{item.category || '-'}</span> },
    {
      key: 'kind',
      header: 'Type',
      cell: (item) => (
        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${item.kind === 'product' ? 'border-info/15 bg-info-soft text-info' : 'border-line bg-muted text-muted-foreground'}`}>
          {item.kind}
        </span>
      ),
    },
    { key: 'price', header: 'Price', align: 'right', cell: (item) => <span className="font-mono text-[12px] tabular-nums">{priceLabel(item)}</span> },
    { key: 'options', header: 'Options', align: 'right', cell: (item) => <span className="font-mono text-[12px]">{variantsFor(item.id).length || '-'}</span> },
    { key: 'status', header: 'Status', cell: (item) => <StatusBadge status={item.is_active ? 'active' : 'inactive'} label={item.is_active ? 'active' : 'hidden'} /> },
    { key: 'actions', header: '', align: 'right', width: '80px', cell: (item) => actions(item) },
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader
        eyebrow="Catalog"
        title="Products & Services"
        meta={<><span>{totals.items} items</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{totals.variants} options</span></>}
        actions={
          <>
            <Button variant="outline" size="sm" className="h-9" onClick={() => setPresetDialog(true)}><Sparkles className="mr-1.5 h-3.5 w-3.5" /> Presets</Button>
            <Button size="sm" className="h-9" onClick={openNew}><Plus className="mr-1.5 h-3.5 w-3.5" /> Item</Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <MetricCard label="Items" value={totals.items} icon={Package} />
        <MetricCard label="Services" value={totals.services} icon={Briefcase} />
        <MetricCard label="Products" value={totals.products} icon={ShoppingBag} />
        <MetricCard label="Options" value={totals.variants} icon={Layers} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(item: CatalogItem) => item.id}
        loading={loading}
        density="compact"
        empty={{ title: 'No items', description: 'Add your first product or service.', icon: <Boxes className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={openNew}>Item</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {items.length}</span>}>
            <SearchInput value={search} onChange={setSearch} placeholder="Search items" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={kindFilter} onChange={(event) => setKindFilter(event.target.value)} aria-label="Filter by type">
              <option value="">All types</option>
              <option value="service">Services</option>
              <option value="product">Products</option>
            </select>
          </FilterBar>
        }
        mobileCard={(item: CatalogItem) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{item.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{item.category || item.unit || 'unit'}</p>
              <div className="mt-1.5"><StatusBadge status={item.is_active ? 'active' : 'inactive'} label={item.is_active ? 'active' : 'hidden'} /></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="font-mono text-[12px] tabular-nums">{priceLabel(item)}</span>
              <div className="flex gap-0.5">{actions(item)}</div>
            </div>
          </div>
        )}
      />

      <BlurDialog
        open={itemDialog}
        onOpenChange={setItemDialog}
        title={`${editing ? 'Edit item' : 'New item'} · ${STEPS[step]}`}
        wide
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setItemDialog(false)} disabled={saving}>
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
              <Button size="sm" onClick={saveItem} disabled={saving}>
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
              <SectionTitle>Item</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Name" className="sm:col-span-2">
                  <Input
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    onBlur={() => {
                      if (!editing) regenerateSku()
                    }}
                  />
                </Field>
                <Field label="Category">
                  <Input
                    value={form.category}
                    onChange={(event) => {
                      const category = event.target.value
                      setForm((current) => ({
                        ...current,
                        category,
                        ...(editing
                          ? {}
                          : { sku: generateSku({ companyName, category, name: current.name, kind: current.kind }) }),
                      }))
                    }}
                    placeholder="Domains, Hosting"
                  />
                </Field>
                <Field label="Type">
                  <select
                    className="form-select"
                    value={form.kind}
                    onChange={(event) => {
                      const kind = event.target.value as CatalogKind
                      setForm((current) => ({
                        ...current,
                        kind,
                        ...(editing
                          ? {}
                          : { sku: generateSku({ companyName, category: current.category, name: current.name, kind }) }),
                      }))
                    }}
                  >
                    <option value="service">Service</option>
                    <option value="product">Product</option>
                  </select>
                </Field>
                <Field label="Unit">
                  <Input value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} />
                </Field>
                <Field label="SKU">
                  <div className="flex h-10 items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/30 px-3.5">
                    <span className="truncate font-mono text-sm tracking-wide">{form.sku || 'Generating'}</span>
                    {!editing || !editing.sku ? (
                      <button
                        type="button"
                        className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                        onClick={regenerateSku}
                        title="Generate another SKU"
                        aria-label="Generate another SKU"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Auto</span>
                    )}
                  </div>
                </Field>
                <Field label="Description" className="sm:col-span-3">
                  <Input
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                  />
                </Field>
              </div>
            </section>
          ) : null}

          {step === 1 ? (
            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle>Price</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-4">
                <Field label="Price">
                  <Input
                    inputMode="decimal"
                    value={form.unit_price}
                    onChange={(event) => setForm({ ...form, unit_price: event.target.value })}
                  />
                </Field>
                <Field label="Cost">
                  <Input
                    inputMode="decimal"
                    value={form.cost_price}
                    onChange={(event) => setForm({ ...form, cost_price: event.target.value })}
                  />
                </Field>
                <Field label="Currency">
                  <select
                    className="form-select"
                    value={form.cost_currency}
                    onChange={(event) => setForm({ ...form, cost_currency: event.target.value })}
                  >
                    <option value="UGX">UGX</option>
                    <option value="USD">USD</option>
                  </select>
                </Field>
                <Field label="Markup %">
                  <Input
                    inputMode="decimal"
                    value={form.markup_percent}
                    onChange={(event) => setForm({ ...form, markup_percent: event.target.value })}
                  />
                </Field>
              </div>
              <div className="mt-3 flex items-center gap-5">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={form.tax_inclusive}
                    onCheckedChange={(checked) => setForm({ ...form, tax_inclusive: Boolean(checked) })}
                  />
                  Tax inclusive
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={form.is_active}
                    onCheckedChange={(checked) => setForm({ ...form, is_active: Boolean(checked) })}
                  />
                  Active
                </label>
              </div>
            </section>
          ) : null}

          {step === 2 ? (
            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle
                action={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setForm((current) => ({ ...current, variants: [...current.variants, blankVariant()] }))}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" /> Option
                  </Button>
                }
              >
                Options
              </SectionTitle>
              {form.variants.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No options</p>
              ) : (
                <div className="space-y-3">
                  {form.variants.map((variant) => (
                    <div key={variant.key} className="grid gap-3 rounded-xl border border-border/50 bg-background/60 p-3 sm:grid-cols-12">
                      <Field label="Name" className="sm:col-span-4">
                        <Input
                          placeholder=".com, Premium"
                          value={variant.name}
                          onChange={(event) => setVariant(variant.key, { name: event.target.value })}
                        />
                      </Field>
                      <Field label="Price" className="sm:col-span-3">
                        <Input
                          className="text-right"
                          inputMode="decimal"
                          value={variant.unit_price}
                          onChange={(event) => setVariant(variant.key, { unit_price: event.target.value })}
                        />
                      </Field>
                      <Field label="Cost" className="sm:col-span-3">
                        <Input
                          className="text-right"
                          inputMode="decimal"
                          value={variant.cost_price}
                          onChange={(event) => setVariant(variant.key, { cost_price: event.target.value })}
                        />
                      </Field>
                      <Field label="Mo." className="sm:col-span-1">
                        <Input
                          className="text-right"
                          inputMode="numeric"
                          value={variant.duration_months}
                          onChange={(event) => setVariant(variant.key, { duration_months: event.target.value })}
                        />
                      </Field>
                      <div className="flex items-end sm:col-span-1">
                        <button
                          type="button"
                          className="flex h-10 w-full items-center justify-center rounded-lg text-muted-foreground/50 transition-colors hover:bg-red-50 hover:text-red-500"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              variants: current.variants.filter((row) => row.key !== variant.key),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {error ? <p className="text-xs text-red-600">{error}</p> : null}
        </div>
      </BlurDialog>

      <BlurDialog
        open={presetDialog}
        onOpenChange={setPresetDialog}
        title="Presets"
        wide
        footer={null}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {presets.map((preset) => (
            <div key={preset.key} className="rounded-xl border border-border/50 bg-muted/10 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    {PRESET_ICONS[preset.icon || ''] || <Boxes className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{preset.name}</p>
                    <p className="text-[11px] text-muted-foreground">{preset.items.length} items</p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => applyPreset(preset)} disabled={applying === preset.key}>
                  {applying === preset.key ? 'Applying' : 'Apply'}
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {preset.items.slice(0, 6).map((item) => (
                  <span key={item.name} className="badge badge-neutral">
                    {item.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        {error ? <p className="mt-3 text-xs text-red-600">{error}</p> : null}
      </BlurDialog>
    </div>
  )
}
