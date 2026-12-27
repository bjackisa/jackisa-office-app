'use client'
import { useEffect, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell } from '@/components/product/cells'

export default function AffiliatePage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [programs, setPrograms] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState({ affiliate_name: '', commission_percent: '' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const loadData = async () => { const ctx = await getSessionContext(); if (!ctx?.companyId) return; setCompanyId(ctx.companyId); const { data } = await supabase.from('affiliate_programs').select('*').eq('company_id', ctx.companyId).order('created_at', { ascending: false }); setPrograms(data || []) }
  useEffect(()=>{loadData()},[])
  const filtered = programs.filter((p)=>{const s=!searchQuery||p.affiliate_name?.toLowerCase().includes(searchQuery.toLowerCase()); const st=!statusFilter||p.status===statusFilter; return s&&st})
  const addProgram = async () => { if (!companyId || !form.affiliate_name || !form.commission_percent) return; await supabase.from('affiliate_programs').insert({ company_id: companyId, affiliate_name: form.affiliate_name, commission_percent: Number(form.commission_percent), status: 'active' }); setForm({ affiliate_name: '', commission_percent: '' }); setDialogOpen(false); await loadData() }
  const columns: DataTableColumn<any>[] = [
    { key: 'name', header: 'Name', cell: (p) => <span className="font-medium text-foreground">{p.affiliate_name}</span> },
    { key: 'rate', header: 'Rate', align: 'right', cell: (p) => <span className="font-mono text-[12px]">{Number(p.commission_percent || 0).toFixed(2)}%</span> },
    { key: 'paid', header: 'Commission Paid', align: 'right', cell: (p) => <MoneyCell value={p.commission_paid} /> },
    { key: 'status', header: 'Status', cell: (p) => <StatusBadge status={p.status} /> },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1100px] mx-auto animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Growth"
        title="Affiliate Program"
        meta={<><span>{programs.length} affiliates</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{filtered.length} shown</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New affiliate</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(p: any) => p.id}
        density="compact"
        empty={{ title: 'No affiliates found', description: 'Add an affiliate to start tracking commissions.', icon: <Search className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New affiliate</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {programs.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search affiliate" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
          </FilterBar>
        }
        mobileCard={(p: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{p.affiliate_name}</p>
              <div className="mt-1.5"><StatusBadge status={p.status} /></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <MoneyCell value={p.commission_paid} />
              <span className="font-mono text-[11px] text-muted-foreground">{Number(p.commission_percent || 0).toFixed(2)}%</span>
            </div>
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New affiliate"
        description="Affiliates are active immediately. Their commission is applied to attributed sales."
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addProgram} disabled={!form.affiliate_name || !form.commission_percent}>Add affiliate</Button>
          </>
        }
      >
        <FormSection title="Affiliate">
          <FormGrid columns={2}>
            <Field label="Affiliate name">
              <Input placeholder="Partner or person" value={form.affiliate_name} onChange={e => setForm({ ...form, affiliate_name: e.target.value })} />
            </Field>
            <Field label="Commission %">
              <Input type="number" min={0} max={100} step={0.01} placeholder="0" value={form.commission_percent} onChange={e => setForm({ ...form, commission_percent: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
