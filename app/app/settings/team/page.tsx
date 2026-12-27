'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  UserPlus, Mail, Clock, CheckCircle, Send,
  Users, RefreshCw, Trash2, Shield,
} from 'lucide-react'
import { PageHeader } from '@/components/product/page-header'
import { MetricCard } from '@/components/product/metric-card'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { UserCell, DateCell } from '@/components/product/cells'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

interface Invitation {
  id: string
  email: string
  full_name: string
  department: string | null
  position: string | null
  status: string
  expires_at: string
  created_at: string
  company_roles?: { name: string } | null
}

export default function TeamManagementPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showInviteForm, setShowInviteForm] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [companyId, setCompanyId] = useState<string | null>(null)

  const [form, setForm] = useState({
    email: '',
    fullName: '',
    department: '',
    position: '',
    roleId: '',
    salary: '',
    msisdn: '',
  })
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const context = await getSessionContext()
      if (!context?.companyId) return
      setCompanyId(context.companyId)

      const [invRes, rolesRes] = await Promise.all([
        supabase
          .from('employee_invitations')
          .select('*, company_roles(name)')
          .eq('company_id', context.companyId)
          .order('created_at', { ascending: false }),
        supabase
          .from('company_roles')
          .select('*')
          .eq('company_id', context.companyId)
          .order('name'),
      ])

      setInvitations(invRes.data || [])
      setRoles(rolesRes.data || [])
    } catch (error) {
      console.error('Failed to load team data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleInvite = async () => {
    if (!form.email || !form.fullName || !form.roleId || !companyId) {
      setMessage({ type: 'error', text: 'Please fill in all required fields.' })
      return
    }

    setSending(true)
    setMessage(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return

      const token = crypto.randomUUID()
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      // Create a shareable invite link. When an email is supplied the link is
      // delivered on email and WhatsApp at once.
      const res = await fetch('/api/companies/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          action: 'create_invite',
          companyId,
          companyRoleId: form.roleId,
          label: form.fullName,
          position: form.position || null,
          department: form.department || null,
          email: form.email,
          msisdn: form.msisdn || null,
          expiresAt: expiresAt.toISOString(),
        }),
      })
      const json = await res.json()
      if (!json.ok) throw new Error(json.error || 'Failed to send invitation')

      // Keep the structured record in sync so the list below stays complete.
      await supabase.from('employee_invitations').insert({
        company_id: companyId,
        company_role_id: form.roleId,
        email: form.email,
        full_name: form.fullName,
        department: form.department || null,
        position: form.position || null,
        salary: form.salary ? parseFloat(form.salary) : null,
        token,
        status: 'pending',
        invited_by: session.user.id,
        expires_at: expiresAt.toISOString(),
      })

      setLastInviteUrl(json.url || null)
      setMessage({ type: 'success', text: `Invitation sent to ${form.email} by email and WhatsApp.` })
      setForm({ email: '', fullName: '', department: '', position: '', roleId: '', salary: '', msisdn: '' })
      loadData()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to send invitation' })
    } finally {
      setSending(false)
    }
  }

  const revokeInvitation = async (id: string) => {
    await supabase
      .from('employee_invitations')
      .update({ status: 'revoked' })
      .eq('id', id)
    loadData()
  }

  const statusKey = (status: string) => status === 'accepted' ? 'success' : status === 'revoked' ? 'blocked' : status === 'expired' ? 'inactive' : status
  const statusLabel = (status: string) => status.charAt(0).toUpperCase() + status.slice(1)

  const pendingCount = invitations.filter(i => i.status === 'pending').length
  const acceptedCount = invitations.filter(i => i.status === 'accepted').length

  const columns: DataTableColumn<Invitation>[] = [
    { key: 'invitee', header: 'Invitee', cell: (inv) => <UserCell name={inv.full_name} secondary={inv.email} /> },
    {
      key: 'role',
      header: 'Role',
      cell: (inv) => (
        <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <Shield className="h-3 w-3 text-faint" />
          {inv.company_roles?.name || '-'}
        </span>
      ),
    },
    { key: 'department', header: 'Department', cell: (inv) => <span className="text-[12px] text-muted-foreground">{inv.department || '-'}</span> },
    { key: 'status', header: 'Status', cell: (inv) => <StatusBadge status={statusKey(inv.status)} label={statusLabel(inv.status)} /> },
    { key: 'sent', header: 'Sent', cell: (inv) => <DateCell value={inv.created_at} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: '70px',
      cell: (inv) => inv.status === 'pending' ? (
        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => revokeInvitation(inv.id)} title="Revoke invitation">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      ) : null,
    },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in">
      {/* Header */}
      <PageHeader
        eyebrow="Settings"
        title="Team Management"
        meta={<><span>{invitations.length} invitations</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{pendingCount} pending</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setShowInviteForm(true)}><UserPlus className="mr-1.5 h-3.5 w-3.5" /> Invite Member</Button>}
      />

      {/* Message */}
      {message && (
        <div className={`mb-6 px-4 py-3 rounded-lg text-sm font-medium ${
          message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'
        }`}>
          {message.text}
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <MetricCard label="Total Invitations" value={invitations.length} icon={Users} />
        <MetricCard label="Pending" value={pendingCount} icon={Clock} tone="warning" />
        <MetricCard label="Accepted" value={acceptedCount} icon={CheckCircle} tone="success" />
      </div>

      <FormDialog
        open={showInviteForm}
        onOpenChange={setShowInviteForm}
        title="Invite team member"
        description="The invite link is sent by email and, when a number is given, by WhatsApp."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setShowInviteForm(false)}>Cancel</Button>
            <Button onClick={handleInvite} disabled={sending}>
              <Send className="w-4 h-4 mr-1.5" />
              {sending ? 'Sending...' : 'Send invitation'}
            </Button>
          </>
        }
      >
        <FormSection title="Person">
          <FormGrid columns={2}>
            <Field label="Email">
              <Input type="email" placeholder="colleague@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Full name">
              <Input placeholder="John Doe" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
            <Field label="Department">
              <Input placeholder="e.g. Finance" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </Field>
            <Field label="Position">
              <Input placeholder="e.g. Senior Accountant" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title="Access">
          <FormGrid columns={2}>
            <Field label="Role">
              <select className="form-select" value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })}>
                <option value="">Select role...</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <Field label="Monthly salary (UGX)">
              <Input type="number" min={0} placeholder="0" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title="Contact">
          <FormGrid columns={2}>
            <Field label="WhatsApp number">
              <Input type="tel" placeholder="e.g. 256700000000" value={form.msisdn} onChange={(e) => setForm({ ...form, msisdn: e.target.value })} />
            </Field>
          </FormGrid>
          {lastInviteUrl && (
            <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
              <span className="text-[11px] text-muted-foreground flex-1 truncate">{lastInviteUrl}</span>
              <button onClick={() => navigator.clipboard?.writeText(lastInviteUrl)} className="text-[11px] font-medium text-primary hover:underline shrink-0">
                Copy link
              </button>
            </div>
          )}
        </FormSection>
      </FormDialog>

      <DataTable
        data={invitations}
        columns={columns}
        getRowId={(inv: Invitation) => inv.id}
        loading={loading}
        density="compact"
        empty={{ title: 'No invitations yet', description: 'Invite your first teammate to get started.', icon: <Mail className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setShowInviteForm(true)}>Invite Member</Button> }}
        toolbar={
          <FilterBar actions={
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={loadData} aria-label="Refresh"><RefreshCw className="h-3.5 w-3.5" /></Button>
          }>
            <h3 className="text-[13px] font-semibold text-foreground">Invitations</h3>
          </FilterBar>
        }
        mobileCard={(inv: Invitation) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{inv.full_name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{inv.email}</p>
              <div className="mt-1.5"><StatusBadge status={statusKey(inv.status)} label={statusLabel(inv.status)} /></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <DateCell value={inv.created_at} />
              {inv.status === 'pending' ? (
                <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => revokeInvitation(inv.id)} title="Revoke invitation">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              ) : null}
            </div>
          </div>
        )}
      />
    </div>
  )
}
