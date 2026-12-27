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
import { StatusBadge } from '@/components/product/status-badge'
import { DateCell } from '@/components/product/cells'

export default function CMSPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [pages, setPages] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState({ title: '', slug: '', content: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    const ctx = await getSessionContext(); if (!ctx?.companyId) return
    setCompanyId(ctx.companyId); setUserId(ctx.userId)
    const { data } = await supabase.from('cms_pages').select('*').eq('company_id', ctx.companyId).order('updated_at', { ascending: false })
    setPages(data || [])
  }
  useEffect(()=>{loadData()},[])
  const filtered = pages.filter((p)=>{const s=!searchQuery||p.title?.toLowerCase().includes(searchQuery.toLowerCase())||p.slug?.toLowerCase().includes(searchQuery.toLowerCase()); const st=!statusFilter||p.status===statusFilter; return s&&st})

  const savePage = async () => { if (!companyId || !userId || !form.title || !form.slug || !form.content) return; await supabase.from('cms_pages').upsert({ company_id: companyId, title: form.title, slug: form.slug, content: form.content, status: 'draft', updated_by: userId }, { onConflict: 'company_id,slug' }); setForm({ title: '', slug: '', content: '' }); setDialogOpen(false); await loadData() }

  const statusKey = (status: string) => status === 'published' ? 'success' : status === 'archived' ? 'closed' : status
  const statusLabel = (status: string) => status.charAt(0).toUpperCase() + status.slice(1)

  const columns: DataTableColumn<any>[] = [
    { key: 'title', header: 'Title', cell: (p) => <span className="font-medium text-foreground">{p.title}</span> },
    { key: 'slug', header: 'Slug', cell: (p) => <span className="font-mono text-[11px] text-muted-foreground">{p.slug}</span> },
    { key: 'status', header: 'Status', cell: (p) => <StatusBadge status={statusKey(p.status)} label={statusLabel(p.status)} /> },
    { key: 'updated', header: 'Updated', cell: (p) => <DateCell value={p.updated_at || p.created_at} /> },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Website"
        title="CMS"
        meta={<><span>{pages.length} pages</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{filtered.length} shown</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New page</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(p: any) => p.id}
        density="compact"
        empty={{ title: 'No CMS pages found', description: 'Create a page to publish content.', icon: <Search className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New page</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {pages.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search title or slug" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="">All Status</option><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
            </select>
          </FilterBar>
        }
        mobileCard={(p: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{p.title}</p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">{p.slug}</p>
              <div className="mt-1.5"><StatusBadge status={statusKey(p.status)} label={statusLabel(p.status)} /></div>
            </div>
            <DateCell value={p.updated_at || p.created_at} />
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New CMS page"
        description="Pages are saved as drafts. Publish when the content is ready."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={savePage} disabled={!form.title || !form.slug || !form.content}>Save page</Button>
          </>
        }
      >
        <FormSection title="Page">
          <FormGrid columns={2}>
            <Field label="Title">
              <Input placeholder="Page title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Slug">
              <Input placeholder="page-slug" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} />
            </Field>
          </FormGrid>
          <Field label="Content">
            <Textarea rows={12} placeholder="Write the page content..." value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
          </Field>
        </FormSection>
      </FormDialog>
    </div>
  )
}
