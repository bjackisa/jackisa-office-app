'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { CatalogItem, CatalogPreset, CatalogVariant, Customer, DiscountCode } from '@/lib/finance/types'
import type { CompanyProfile } from './document-form'

const EMPTY_COMPANY: CompanyProfile = {
  name: 'Jackisa Office',
  address: null,
  city: null,
  phone: null,
  email: null,
  tin: null,
  currency: 'UGX',
}

/** The registers every finance form reads from. */
export function useFinanceSetup(companyId: string | null) {
  const [company, setCompany] = useState<CompanyProfile>(EMPTY_COMPANY)
  const [contacts, setContacts] = useState<Customer[]>([])
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [variants, setVariants] = useState<CatalogVariant[]>([])
  const [presets, setPresets] = useState<CatalogPreset[]>([])
  const [discounts, setDiscounts] = useState<DiscountCode[]>([])

  const reload = useCallback(async () => {
    if (!companyId) return

    const [companyRes, contactsRes, catalogRes, variantsRes, presetsRes, discountsRes] = await Promise.all([
      supabase
        .from('companies')
        .select('name, address, city, phone, email, tin, tax_id, currency')
        .eq('id', companyId)
        .maybeSingle(),
      supabase.from('customers').select('*').eq('company_id', companyId).order('name'),
      supabase.from('catalog_items').select('*').eq('company_id', companyId).eq('is_active', true).order('name'),
      supabase
        .from('catalog_item_variants')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_active', true)
        .order('sort_order'),
      supabase.from('catalog_presets').select('*').eq('is_system', true).order('sort_order'),
      supabase.from('finance_discounts').select('*').eq('company_id', companyId).eq('is_active', true).order('code'),
    ])

    if (companyRes.data) {
      setCompany({
        name: String(companyRes.data.name || 'Jackisa Office'),
        address: companyRes.data.address || null,
        city: companyRes.data.city || null,
        phone: companyRes.data.phone || null,
        email: companyRes.data.email || null,
        tin: companyRes.data.tin || companyRes.data.tax_id || null,
        currency: String(companyRes.data.currency || 'UGX'),
      })
    }
    setContacts((contactsRes.data || []) as Customer[])
    setCatalog((catalogRes.data || []) as CatalogItem[])
    setVariants((variantsRes.data || []) as CatalogVariant[])
    setPresets((presetsRes.data || []) as CatalogPreset[])
    setDiscounts((discountsRes.data || []) as DiscountCode[])
  }, [companyId])

  useEffect(() => {
    reload()
  }, [reload])

  return { company, contacts, catalog, variants, presets, discounts, reload }
}
