'use client'

import { useEffect, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { Search } from 'lucide-react'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { DateCell } from '@/components/product/cells'

export default function LegalPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [docs, setDocs] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [form, setForm] = useState({ name: '', document_type: '', template_content: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    const ctx = await getSessionContext(); if (!ctx?.companyId) return
    setCompanyId(ctx.companyId); setUserId(ctx.userId)
    const { data } = await supabase.from('legal_document_templates').select('*').eq('company_id', ctx.companyId).order('created_at', { ascending: false })
    setDocs(data || [])
  }
  useEffect(()=>{loadData()},[])

  const filtered = docs.filter((d)=>!searchQuery||d.name?.toLowerCase().includes(searchQuery.toLowerCase())||d.document_type?.toLowerCase().includes(searchQuery.toLowerCase()))

  const addDoc = async () => {
    if (!companyId || !userId || !form.name || !form.document_type || !form.template_content) return
    await supabase.from('legal_document_templates').insert({ company_id: companyId, name: form.name, document_type: form.document_type, template_content: form.template_content, created_by: userId })
    setForm({ name: '', document_type: '', template_content: '' })
    setDialogOpen(false)
    await loadData()
  }

  const columns: DataTableColumn<any>[] = [
    { key: 'name', header: 'Name', cell: (d) => <span className="font-medium text-foreground">{d.name}</span> },
    { key: 'type', header: 'Type', cell: (d) => <span className="text-[12px] text-muted-foreground">{d.document_type}</span> },
    { key: 'updated', header: 'Updated', cell: (d) => <DateCell value={d.created_at} /> },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Legal"
        title="Legal Documents"
        meta={<><span>{docs.length} templates</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{filtered.length} shown</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New template</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(d: any) => d.id}
        density="compact"
        empty={{ title: 'No templates found', description: 'Add a template to get started.', icon: <Search className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New template</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {docs.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search template or type" className="w-full sm:w-64" />
          </FilterBar>
        }
        mobileCard={(d: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{d.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{d.document_type}</p>
            </div>
            <DateCell value={d.created_at} />
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New legal template"
        description="Templates are reusable documents your team can send to clients."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addDoc} disabled={!form.name || !form.document_type || !form.template_content}>Save template</Button>
          </>
        }
      >
        <FormSection title="Template">
          <FormGrid columns={2}>
            <Field label="Template name">
              <Input placeholder="e.g. Service agreement" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Document type">
              <Input placeholder="e.g. Contract" value={form.document_type} onChange={e => setForm({ ...form, document_type: e.target.value })} />
            </Field>
          </FormGrid>
          <Field label="Content">
            <Textarea rows={10} placeholder="Write the template content..." value={form.template_content} onChange={e => setForm({ ...form, template_content: e.target.value })} />
          </Field>
        </FormSection>
      </FormDialog>
    </div>
  )
}
