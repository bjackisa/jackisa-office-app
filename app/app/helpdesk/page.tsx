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
import { apiJson } from '@/lib/api'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { UserCell } from '@/components/product/cells'

export default function HelpdeskPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [tickets, setTickets] = useState<any[]>([])
  const [employees, setEmployees] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState({ subject: '', description: '', priority: 'medium', assigned_to: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    const ctx = await getSessionContext(); if (!ctx?.companyId) return
    setCompanyId(ctx.companyId); setUserId(ctx.userId)
    const [tRes, eRes] = await Promise.all([
      supabase.from('support_tickets').select('*, company_employees(users(full_name))').eq('company_id', ctx.companyId).order('created_at', { ascending: false }),
      supabase.from('company_employees').select('id, user_id, users(full_name)').eq('company_id', ctx.companyId).eq('status', 'active')
    ])
    setTickets(tRes.data || [])
    setEmployees(eRes.data || [])
  }
  useEffect(()=>{loadData()},[])

  const filtered = tickets.filter((t)=>{const s=!searchQuery||t.ticket_number?.toLowerCase().includes(searchQuery.toLowerCase())||t.subject?.toLowerCase().includes(searchQuery.toLowerCase()); const st=!statusFilter||t.status===statusFilter; return s&&st})

  const createTicket = async () => {
    if (!companyId || !userId || !form.subject) return
    const ticketNumber = `TK-${Date.now()}`
    await supabase.from('support_tickets').insert({
      company_id: companyId,
      ticket_number: ticketNumber,
      subject: form.subject,
      description: form.description || null,
      priority: form.priority,
      status: 'open',
      assigned_to: form.assigned_to || null,
      reported_by: userId,
    })

    // Notify the assignee (or the company admins). The engine resolves email +
    // WhatsApp recipients from the database, and the template now includes a
    // direct link to open and respond to the ticket.
    const assignee = employees.find((e) => e.id === form.assigned_to)
    const ticketUrl = `${window.location.origin}/app/helpdesk`
    void apiJson('/api/notify/event', {
      method: 'POST',
      body: JSON.stringify({
        companyId,
        event: 'helpdesk.ticket',
        dedupeKey: `helpdesk.ticket:${ticketNumber}`,
        userIds: assignee?.user_id ? [assignee.user_id] : [],
        notifyCompanyAdmins: !assignee?.user_id,
        subjectType: 'ticket',
        data: {
          reference: ticketNumber,
          subject: form.subject,
          priority: form.priority,
          ticketUrl,
        },
      }),
    }).catch((e) => console.error('[helpdesk.ticket] notify failed', e))

    setForm({ subject: '', description: '', priority: 'medium', assigned_to: '' })
    setDialogOpen(false)
    await loadData()
  }

  const statusKey = (status: string) => status === 'in_progress' ? 'pending' : status === 'closed' ? 'success' : status
  const statusLabel = (status: string) => status === 'in_progress' ? 'In progress' : status.charAt(0).toUpperCase() + status.slice(1)
  const priorityKey = (priority: string) => priority === 'urgent' ? 'high' : priority

  const columns: DataTableColumn<any>[] = [
    { key: 'ticket', header: 'Ticket', cell: (t) => <span className="font-mono text-[12px] text-muted-foreground">{t.ticket_number}</span> },
    { key: 'subject', header: 'Subject', cell: (t) => <span className="font-medium text-foreground">{t.subject}</span> },
    { key: 'priority', header: 'Priority', cell: (t) => <StatusBadge status={priorityKey(t.priority)} label={statusLabel(t.priority)} /> },
    { key: 'assignee', header: 'Assigned', cell: (t) => t.company_employees?.users?.full_name ? <UserCell name={t.company_employees.users.full_name} /> : <span className="text-[12px] text-muted-foreground">-</span> },
    { key: 'status', header: 'Status', cell: (t) => <StatusBadge status={statusKey(t.status)} label={statusLabel(t.status)} /> },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1300px] mx-auto animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Support"
        title="Help Desk"
        meta={<><span>{tickets.length} tickets</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{filtered.length} shown</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New ticket</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(t: any) => t.id}
        density="compact"
        empty={{ title: 'No tickets found', description: 'Create a ticket to get started.', icon: <Search className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New ticket</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {tickets.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search ticket or subject" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="">All Status</option><option value="open">Open</option><option value="in_progress">In Progress</option><option value="closed">Closed</option>
            </select>
          </FilterBar>
        }
        mobileCard={(t: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-muted-foreground">{t.ticket_number}</p>
              <p className="truncate text-[12px] font-medium">{t.subject}</p>
              <div className="mt-1.5"><StatusBadge status={statusKey(t.status)} label={statusLabel(t.status)} /></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <StatusBadge status={priorityKey(t.priority)} label={statusLabel(t.priority)} />
              <span className="truncate text-[11px] text-muted-foreground">{t.company_employees?.users?.full_name || '-'}</span>
            </div>
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New support ticket"
        description="Assign a teammate or leave it unassigned for the company admins."
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={createTicket} disabled={!form.subject}>Create ticket</Button>
          </>
        }
      >
        <FormSection title="Ticket">
          <FormGrid columns={2}>
            <Field label="Subject" className="sm:col-span-2">
              <Input placeholder="Short summary of the issue" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
            </Field>
            <Field label="Priority">
              <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
              </select>
            </Field>
            <Field label="Assignee">
              <select className="form-select" value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })}>
                <option value="">Unassigned</option>
                {employees.map((e: any) => <option key={e.id} value={e.id}>{e.users?.full_name}</option>)}
              </select>
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Textarea rows={6} placeholder="What happened, and what should be done?" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
