'use client'

import { useEffect, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search, Settings2, Save, Shield } from 'lucide-react'
import { allFeatureSlugs, featureDef, TIER_LABELS } from '@/lib/lic/features'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'

export default function RolesPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [roles, setRoles] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [defaultFilter, setDefaultFilter] = useState('')
  const [form, setForm] = useState({ name: '', description: '' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [grants, setGrants] = useState<Record<string, Record<string, boolean>>>({})
  const [savingRole, setSavingRole] = useState<string | null>(null)

  const loadData = async () => {
    const ctx = await getSessionContext(); if (!ctx?.companyId) return
    setCompanyId(ctx.companyId)
    const { data } = await supabase.from('company_roles').select('*').eq('company_id', ctx.companyId).order('name')
    setRoles(data || [])

    const { data: roleGrants } = await supabase
      .from('company_role_features')
      .select('company_role_id, feature_slug, enabled')
    const byRole: Record<string, Record<string, boolean>> = {}
    for (const g of roleGrants || []) {
      byRole[g.company_role_id] = byRole[g.company_role_id] || {}
      byRole[g.company_role_id][g.feature_slug] = g.enabled
    }
    setGrants(byRole)
  }
  useEffect(()=>{loadData()},[])

  const filtered = roles.filter((role) => {
    const matchSearch = !searchQuery || role.name?.toLowerCase().includes(searchQuery.toLowerCase()) || role.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchDefault = !defaultFilter || String(role.is_default) === defaultFilter
    return matchSearch && matchDefault
  })

  const addRole = async () => {
    if (!companyId || !form.name) return
    await supabase.from('company_roles').insert({ company_id: companyId, name: form.name, description: form.description || null, is_default: false })
    setForm({ name: '', description: '' })
    setDialogOpen(false)
    await loadData()
  }

  const setGrant = (roleId: string, slug: string, enabled: boolean) => {
    setGrants((g) => ({ ...g, [roleId]: { ...(g[roleId] || {}), [slug]: enabled } }))
  }

  const saveGrants = async (roleId: string) => {
    setSavingRole(roleId)
    const rows = Object.entries(grants[roleId] || {}).map(([feature_slug, enabled]) => ({
      company_role_id: roleId,
      feature_slug,
      enabled,
    }))
    if (rows.length) {
      await supabase.from('company_role_features').upsert(rows, { onConflict: 'company_role_id,feature_slug' })
    }
    setSavingRole(null)
  }

  const featureSlugs = allFeatureSlugs()

  const grantedCount = (roleId: string) => Object.values(grants[roleId] || {}).filter(Boolean).length

  const columns: DataTableColumn<any>[] = [
    { key: 'role', header: 'Role', cell: (r) => <span className="font-medium text-foreground">{r.name}</span> },
    { key: 'description', header: 'Description', cell: (r) => <span className="text-[12px] text-muted-foreground">{r.description || '-'}</span> },
    {
      key: 'type',
      header: 'Type',
      cell: (r) => (
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${r.is_default ? 'border-info/15 bg-info-soft text-info' : 'border-line bg-muted text-muted-foreground'}`}>
          <Shield className="h-3 w-3" />
          {r.is_default ? 'Default' : 'Custom'}
        </span>
      ),
    },
    {
      key: 'access',
      header: 'Access',
      align: 'right',
      width: '150px',
      cell: (r) => (
        <Button size="sm" variant="outline" className="h-7" onClick={() => setExpanded(r.id)}>
          <Settings2 className="mr-1 h-3.5 w-3.5" />
          {grantedCount(r.id) > 0 ? `${grantedCount(r.id)} granted` : 'Configure'}
        </Button>
      ),
    },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1000px] mx-auto animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Roles & Permissions"
        meta={<><span>{roles.length} roles</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{filtered.length} shown</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New role</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(r: any) => r.id}
        density="compact"
        empty={{ title: 'No roles found', description: 'Add a role to start assigning access.', icon: <Search className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New role</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {roles.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search role or description" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={defaultFilter} onChange={e => setDefaultFilter(e.target.value)} aria-label="Filter by type">
              <option value="">All Types</option>
              <option value="true">Default</option>
              <option value="false">Custom</option>
            </select>
          </FilterBar>
        }
        mobileCard={(r: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{r.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{r.description || '-'}</p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">{r.is_default ? 'Default' : 'Custom'}</p>
            </div>
            <Button size="sm" variant="outline" className="h-7" onClick={() => setExpanded(r.id)}>
              {grantedCount(r.id) > 0 ? `${grantedCount(r.id)} granted` : 'Configure'}
            </Button>
          </div>
        )}
      />

      <FormDialog
        open={expanded !== null}
        onOpenChange={(open) => { if (!open) setExpanded(null) }}
        title={`Modules for ${roles.find((r) => r.id === expanded)?.name || 'role'}`}
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setExpanded(null)}>Close</Button>
            <Button onClick={() => expanded && saveGrants(expanded)} disabled={!expanded || savingRole === expanded}>
              <Save className="mr-1.5 h-4 w-4" />
              {savingRole === expanded ? 'Saving...' : 'Save access'}
            </Button>
          </>
        }
      >
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {featureSlugs.map((slug) => {
            const def = featureDef(slug)
            const on = (grants[expanded || ''] || {})[slug] ?? false
            return (
              <label key={slug} className="flex items-center gap-2.5 rounded-lg border border-line/60 px-3 py-2 hover:bg-surface-2">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) => expanded && setGrant(expanded, slug, e.target.checked)}
                  className="accent-primary"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-medium text-foreground">{def?.name || slug}</span>
                  <span className="block text-[10px] capitalize text-muted-foreground">
                    needs {def ? TIER_LABELS[def.minTier] : 'Starter'} · {def?.category || 'custom'}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
      </FormDialog>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New role"
        description="Roles group module permissions. You can grant access after creating the role."
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addRole} disabled={!form.name}>Create role</Button>
          </>
        }
      >
        <FormSection title="Role">
          <FormGrid columns={1}>
            <Field label="Role name">
              <Input placeholder="e.g. Finance manager" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Description">
              <Input placeholder="Optional description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
