'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { BlurDialog, Field } from '@/components/finance/primitives'
import { formatMoney } from '@/lib/finance/money'
import {
  CalendarClock,
  CheckCircle2,
  Globe2,
  Link2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react'

interface LocalDomain {
  id: string
  domain: string
  customer_id: string | null
  customer_name: string | null
  invoice_id: string | null
  invoice_number: string | null
  status: string
  registered_at: string | null
  expires_at: string | null
  auto_renew: boolean
  price: number | null
  currency: string
  notes: string | null
}

interface RegistrarDomain {
  name: string
  autoRenew?: boolean
  registrationDate?: string
  expirationDate?: string
  lifecycleStatus?: string
  nameservers?: { hosts?: string[] }
}

interface DomainRow {
  domain: string
  local?: LocalDomain
  registrar?: RegistrarDomain
  customerName?: string | null
  invoiceNumber?: string | null
  expires?: string | null
  autoRenew?: boolean
  status: string
}

interface CheckResult {
  domain: string
  availability?: { result?: string }
  pricing?: { suggestedUgx?: number | null; renew?: number | null }
  tracked?: { customer_name?: string | null; expires_at?: string | null } | null
  registrar?: { expirationDate?: string; lifecycleStatus?: string } | null
}

interface DnsRecord {
  type: string
  name: string
  ttl?: number
  address?: string
  cname?: string
  aliasName?: string
  value?: string
  exchange?: string
  preference?: number
  nameserver?: string
}

const STATUS_CLASS: Record<string, string> = {
  available: 'badge-success',
  registered: 'badge-success',
  active: 'badge-success',
  expiring: 'badge-warning',
  taken: 'badge-danger',
  expired: 'badge-danger',
  unknown: 'badge-neutral',
}

const dayDiff = (date?: string | null) => {
  if (!date) return Number.POSITIVE_INFINITY
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000)
}

const recordValue = (record: DnsRecord) =>
  record.address || record.cname || record.aliasName || record.value || record.exchange || record.nameserver || '-'

export default function DomainsPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [currency, setCurrency] = useState('UGX')
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([])
  const [local, setLocal] = useState<LocalDomain[]>([])
  const [registrar, setRegistrar] = useState<RegistrarDomain[]>([])
  const [configured, setConfigured] = useState(false)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [checkOpen, setCheckOpen] = useState(false)
  const [checkInput, setCheckInput] = useState('')
  const [checking, setChecking] = useState(false)
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null)
  const [checkError, setCheckError] = useState<string | null>(null)

  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<LocalDomain | null>(null)
  const [form, setForm] = useState({
    domain: '',
    customer_id: '',
    expires_at: '',
    price: '',
    auto_renew: true,
    notes: '',
  })

  const [detail, setDetail] = useState<DomainRow | null>(null)
  const [dns, setDns] = useState<DnsRecord[]>([])
  const [dnsLoading, setDnsLoading] = useState(false)
  const [dnsError, setDnsError] = useState<string | null>(null)
  const [dnsForm, setDnsForm] = useState({ type: 'A', name: '@', value: '', ttl: '3600', preference: '10' })

  const authHeaders = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    return { Authorization: `Bearer ${data.session?.access_token || ''}` }
  }, [])

  const fetchRegistrar = useCallback(
    async (id: string) => {
      setSyncing(true)
      try {
        const response = await fetch(`/api/spaceship/domains?company_id=${encodeURIComponent(id)}`, {
          headers: await authHeaders(),
        })
        const payload = await response.json().catch(() => ({}))
        if (response.ok && payload.ok) setRegistrar(payload.domains || [])
      } finally {
        setSyncing(false)
      }
    },
    [authHeaders]
  )

  const load = useCallback(async () => {
    setLoading(true)
    const ctx = await getSessionContext()
    if (!ctx?.companyId) {
      setLoading(false)
      return
    }
    setCompanyId(ctx.companyId)
    setUserId(ctx.userId)

    const [companyRes, customersRes, localRes, statusRes] = await Promise.all([
      supabase.from('companies').select('currency').eq('id', ctx.companyId).maybeSingle(),
      supabase.from('customers').select('id, name').eq('company_id', ctx.companyId).order('name'),
      supabase.from('domain_overview').select('*').eq('company_id', ctx.companyId).order('domain'),
      fetch(`/api/spaceship/status?company_id=${encodeURIComponent(ctx.companyId)}`, { headers: await authHeaders() }),
    ])

    setCurrency(String(companyRes.data?.currency || 'UGX'))
    setCustomers(customersRes.data || [])
    setLocal((localRes.data || []) as LocalDomain[])

    const status = await statusRes.json().catch(() => ({}))
    const on = Boolean(status?.configured)
    setConfigured(on)
    if (on) await fetchRegistrar(ctx.companyId)
    else setRegistrar([])

    setLoading(false)
  }, [authHeaders, fetchRegistrar])

  useEffect(() => {
    load()
  }, [load])

  const rows = useMemo(() => {
    const map = new Map<string, DomainRow>()
    for (const item of registrar) {
      const key = item.name.toLowerCase()
      map.set(key, {
        domain: item.name,
        registrar: item,
        status: item.lifecycleStatus || 'registered',
        expires: item.expirationDate ? item.expirationDate.slice(0, 10) : null,
        autoRenew: item.autoRenew,
      })
    }
    for (const item of local) {
      const key = item.domain.toLowerCase()
      const row = map.get(key) || { domain: item.domain, status: item.status }
      row.local = item
      row.customerName = item.customer_name
      row.invoiceNumber = item.invoice_number
      row.expires = row.expires || item.expires_at
      row.autoRenew = row.autoRenew ?? item.auto_renew
      map.set(key, row)
    }
    return Array.from(map.values()).sort((a, b) => a.domain.localeCompare(b.domain))
  }, [registrar, local])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (term && !`${row.domain} ${row.customerName || ''}`.toLowerCase().includes(term)) return false
      if (statusFilter && row.status !== statusFilter) return false
      return true
    })
  }, [rows, search, statusFilter])

  const totals = useMemo(
    () => ({
      domains: rows.length,
      expiring: rows.filter((row) => dayDiff(row.expires) <= 30 && dayDiff(row.expires) >= 0).length,
      autoRenew: rows.filter((row) => row.autoRenew).length,
      unlinked: rows.filter((row) => !row.local).length,
    }),
    [rows]
  )

  const openEditor = (item?: LocalDomain | null, prefill?: { domain?: string; price?: number | null }) => {
    setEditing(item || null)
    setForm({
      domain: item?.domain || prefill?.domain || '',
      customer_id: item?.customer_id || '',
      expires_at: item?.expires_at || '',
      price: item?.price != null ? String(item.price) : prefill?.price ? String(prefill.price) : '',
      auto_renew: item?.auto_renew ?? true,
      notes: item?.notes || '',
    })
    setEditorOpen(true)
  }

  const saveDomain = async () => {
    if (!companyId || !form.domain.trim()) return
    const payload = {
      company_id: companyId,
      domain: form.domain.trim().toLowerCase(),
      customer_id: form.customer_id || null,
      expires_at: form.expires_at || null,
      price: form.price ? Number(form.price) : null,
      currency,
      auto_renew: form.auto_renew,
      notes: form.notes || null,
      created_by: userId,
    }
    if (editing?.id) {
      await supabase.from('company_domains').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('company_domains').upsert(payload, { onConflict: 'company_id,domain' })
    }
    setEditorOpen(false)
    await load()
  }

  const removeDomain = async (item: LocalDomain) => {
    if (!window.confirm(`Remove ${item.domain} from the register?`)) return
    await supabase.from('company_domains').delete().eq('id', item.id)
    setDetail(null)
    await load()
  }

  const runCheck = async () => {
    if (!companyId || !checkInput.trim()) return
    setChecking(true)
    setCheckError(null)
    setCheckResult(null)
    const response = await fetch(
      `/api/spaceship/check?company_id=${encodeURIComponent(companyId)}&domain=${encodeURIComponent(checkInput.trim())}`,
      { headers: await authHeaders() }
    )
    const payload = await response.json().catch(() => ({}))
    setChecking(false)
    if (!response.ok || !payload.ok) {
      setCheckError(payload.error || 'Check failed')
      return
    }
    setCheckResult(payload)
  }

  const openDetail = async (row: DomainRow) => {
    setDetail(row)
    setDns([])
    setDnsError(null)
    if (!row.registrar || !companyId) return
    setDnsLoading(true)
    const response = await fetch(
      `/api/spaceship/domains/${encodeURIComponent(row.domain)}/dns?company_id=${encodeURIComponent(companyId)}`,
      { headers: await authHeaders() }
    )
    const payload = await response.json().catch(() => ({}))
    setDnsLoading(false)
    if (response.ok && payload.ok) setDns(payload.records || [])
    else setDnsError(payload.error || 'Could not load DNS records')
  }

  const toggleAutoRenew = async (row: DomainRow) => {
    if (!companyId || !row.registrar) return
    const next = !row.autoRenew
    const response = await fetch(
      `/api/spaceship/domains/${encodeURIComponent(row.domain)}/autorenew?company_id=${encodeURIComponent(companyId)}`,
      {
        method: 'PUT',
        headers: { ...(await authHeaders()), 'Content-Type': 'application/json' },
        body: JSON.stringify({ isEnabled: next }),
      }
    )
    if (!response.ok) return
    setRegistrar((prev) =>
      prev.map((item) => (item.name.toLowerCase() === row.domain.toLowerCase() ? { ...item, autoRenew: next } : item))
    )
    setDetail((prev) => (prev ? { ...prev, autoRenew: next } : prev))
  }

  const addDnsRecord = async () => {
    if (!detail || !companyId || !dnsForm.value.trim()) return
    const item: DnsRecord = { type: dnsForm.type, name: dnsForm.name.trim() || '@', ttl: Number(dnsForm.ttl) || 3600 }
    if (dnsForm.type === 'A' || dnsForm.type === 'AAAA') item.address = dnsForm.value.trim()
    else if (dnsForm.type === 'CNAME') item.cname = dnsForm.value.trim()
    else if (dnsForm.type === 'TXT') item.value = dnsForm.value.trim()
    else if (dnsForm.type === 'MX') {
      item.exchange = dnsForm.value.trim()
      item.preference = Number(dnsForm.preference) || 10
    } else if (dnsForm.type === 'NS') item.nameserver = dnsForm.value.trim()

    setDnsLoading(true)
    setDnsError(null)
    const response = await fetch(
      `/api/spaceship/domains/${encodeURIComponent(detail.domain)}/dns?company_id=${encodeURIComponent(companyId)}`,
      {
        method: 'PUT',
        headers: { ...(await authHeaders()), 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [item] }),
      }
    )
    const payload = await response.json().catch(() => ({}))
    setDnsLoading(false)
    if (response.ok && payload.ok) {
      setDns(payload.records || [])
      setDnsForm({ type: 'A', name: '@', value: '', ttl: '3600', preference: '10' })
    } else {
      setDnsError(payload.error || 'Could not save the record')
    }
  }

  const removeDnsRecord = async (record: DnsRecord) => {
    if (!detail || !companyId) return
    if (!window.confirm(`Delete ${record.type} ${record.name}?`)) return
    setDnsLoading(true)
    setDnsError(null)
    const response = await fetch(
      `/api/spaceship/domains/${encodeURIComponent(detail.domain)}/dns?company_id=${encodeURIComponent(companyId)}`,
      {
        method: 'DELETE',
        headers: { ...(await authHeaders()), 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ type: record.type, name: record.name }] }),
      }
    )
    const payload = await response.json().catch(() => ({}))
    setDnsLoading(false)
    if (response.ok && payload.ok) setDns(payload.records || [])
    else setDnsError(payload.error || 'Could not delete the record')
  }

  const availability = checkResult?.availability?.result

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Globe2 className="w-6 h-6 text-primary" /> Domains
        </h1>
        <div className="flex gap-2">
          {configured ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => companyId && fetchRegistrar(companyId)}
              disabled={syncing}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${syncing ? 'animate-spin' : ''}`} /> Sync
            </Button>
          ) : null}
          <Button size="sm" onClick={() => setCheckOpen(true)}>
            <Search className="w-4 h-4 mr-2" /> Check
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Domains</p>
          <p className="text-lg font-semibold mt-1">{totals.domains}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <CalendarClock className="w-3.5 h-3.5" /> Expiring 30d
          </p>
          <p className="text-lg font-semibold mt-1">{totals.expiring}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Auto-renew
          </p>
          <p className="text-lg font-semibold mt-1">{totals.autoRenew}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <Link2 className="w-3.5 h-3.5" /> Unlinked
          </p>
          <p className="text-lg font-semibold mt-1">{totals.unlinked}</p>
        </Card>
      </div>

      <Card className="p-4 mb-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
          <Input
            className="pl-10"
            placeholder="Search domains"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <select className="form-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="">All status</option>
          <option value="registered">Registered</option>
          <option value="expiring">Expiring</option>
          <option value="expired">Expired</option>
        </select>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted/40 flex items-center justify-center mx-auto mb-4">
              <Globe2 className="w-6 h-6 text-muted-foreground/25" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">No domains</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Client</th>
                  <th>Expires</th>
                  <th>Auto-renew</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.domain} className="group cursor-pointer" onClick={() => openDetail(row)}>
                    <td>
                      <span className="font-medium text-foreground">{row.domain}</span>
                      {row.invoiceNumber ? (
                        <span className="block text-[11px] text-muted-foreground">{row.invoiceNumber}</span>
                      ) : null}
                    </td>
                    <td className="text-xs text-muted-foreground">{row.customerName || '-'}</td>
                    <td className="font-mono text-xs">
                      {row.expires || '-'}
                      {row.expires && dayDiff(row.expires) <= 30 ? (
                        <span className="block text-[10px] text-amber-500">{dayDiff(row.expires)}d</span>
                      ) : null}
                    </td>
                    <td>
                      <span className={`badge ${row.autoRenew ? 'badge-success' : 'badge-neutral'}`}>
                        {row.autoRenew ? 'on' : 'off'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${STATUS_CLASS[row.status] || 'badge-neutral'}`}>{row.status}</span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60"
                          onClick={(event) => {
                            event.stopPropagation()
                            openEditor(row.local, { domain: row.domain, price: row.local?.price })
                          }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        {row.local ? (
                          <button
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={(event) => {
                              event.stopPropagation()
                              removeDomain(row.local!)
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <BlurDialog
        open={checkOpen}
        onOpenChange={setCheckOpen}
        title="Check domain"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setCheckOpen(false)}>
              Close
            </Button>
            <Button size="sm" onClick={runCheck} disabled={checking || !checkInput.trim()}>
              {checking ? <Spinner className="w-4 h-4 mr-2" /> : <Search className="w-4 h-4 mr-2" />} Check
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input
            placeholder="clientdomain.com"
            value={checkInput}
            onChange={(event) => setCheckInput(event.target.value)}
          />
          {checkError ? <p className="text-xs text-destructive">{checkError}</p> : null}
          {checkResult ? (
            <div className="rounded-xl border border-border/60 p-4 space-y-2">
              <div className="flex items-center gap-2">
                <span
                  className={`badge ${availability === 'available' ? 'badge-success' : availability === 'taken' ? 'badge-danger' : 'badge-warning'}`}
                >
                  {availability === 'available' ? (
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                  ) : (
                    <XCircle className="w-3 h-3 mr-1" />
                  )}
                  {availability || 'unknown'}
                </span>
                <span className="text-sm font-medium">{checkResult.domain}</span>
              </div>
              {checkResult.pricing?.suggestedUgx ? (
                <p className="text-sm">
                  {formatMoney(checkResult.pricing.suggestedUgx, currency)}
                  <span className="text-xs text-muted-foreground ml-2">
                    renewal · USD {checkResult.pricing.renew?.toFixed(2)}
                  </span>
                </p>
              ) : null}
              {checkResult.tracked ? (
                <p className="text-xs text-muted-foreground">
                  {checkResult.tracked.customer_name || 'Tracked'}
                  {checkResult.tracked.expires_at ? ` · ${checkResult.tracked.expires_at}` : ''}
                </p>
              ) : null}
              {checkResult.registrar?.expirationDate ? (
                <p className="text-xs text-muted-foreground">
                  Registrar · {checkResult.registrar.expirationDate.slice(0, 10)}
                </p>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCheckOpen(false)
                  openEditor(null, { domain: checkResult.domain, price: checkResult.pricing?.suggestedUgx })
                }}
              >
                <Plus className="w-4 h-4 mr-2" /> Add to register
              </Button>
            </div>
          ) : null}
        </div>
      </BlurDialog>

      <BlurDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        title={editing ? 'Edit domain' : 'Add domain'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={saveDomain} disabled={!form.domain.trim()}>
              Save
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Domain" className="md:col-span-2">
            <Input
              value={form.domain}
              disabled={Boolean(editing)}
              onChange={(event) => setForm((prev) => ({ ...prev, domain: event.target.value }))}
            />
          </Field>
          <Field label="Client">
            <select
              className="form-select"
              value={form.customer_id}
              onChange={(event) => setForm((prev) => ({ ...prev, customer_id: event.target.value }))}
            >
              <option value="">Unlinked</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Expires">
            <Input
              type="date"
              value={form.expires_at}
              onChange={(event) => setForm((prev) => ({ ...prev, expires_at: event.target.value }))}
            />
          </Field>
          <Field label="Renewal price">
            <Input
              inputMode="decimal"
              value={form.price}
              onChange={(event) => setForm((prev) => ({ ...prev, price: event.target.value }))}
            />
          </Field>
          <Field label="Auto-renew">
            <label className="flex items-center gap-2 h-10 text-sm">
              <input
                type="checkbox"
                checked={form.auto_renew}
                onChange={(event) => setForm((prev) => ({ ...prev, auto_renew: event.target.checked }))}
              />
              Renew automatically
            </label>
          </Field>
          <Field label="Notes" className="md:col-span-2">
            <Input
              value={form.notes}
              onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
            />
          </Field>
        </div>
      </BlurDialog>

      <BlurDialog
        open={Boolean(detail)}
        onOpenChange={(open) => !open && setDetail(null)}
        title={detail?.domain || 'Domain'}
        wide
        footer={
          <div className="flex justify-end gap-2">
            {detail?.local ? (
              <Button variant="outline" size="sm" onClick={() => removeDomain(detail.local!)}>
                <Trash2 className="w-4 h-4 mr-2" /> Remove
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const row = detail
                setDetail(null)
                openEditor(row?.local, { domain: row?.domain, price: row?.local?.price })
              }}
            >
              {detail?.local ? 'Edit link' : 'Link to client'}
            </Button>
            <Button size="sm" onClick={() => setDetail(null)}>
              Close
            </Button>
          </div>
        }
      >
        {detail ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</p>
                <p className="font-medium">{detail.status}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Expires</p>
                <p className="font-medium">{detail.expires || '-'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Client</p>
                <p className="font-medium">{detail.customerName || '-'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Invoice</p>
                <p className="font-medium">{detail.invoiceNumber || '-'}</p>
              </div>
            </div>

            {detail.registrar ? (
              <>
                <div className="flex items-center justify-between rounded-xl border border-border/60 p-3">
                  <div>
                    <p className="text-sm font-medium">Auto-renew</p>
                    <p className="text-[11px] text-muted-foreground">
                      {detail.registrar.nameservers?.hosts?.join(', ') || 'Nameservers not set'}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => toggleAutoRenew(detail)}>
                    {detail.autoRenew ? 'Turn off' : 'Turn on'}
                  </Button>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium">DNS records</p>
                    {dnsLoading ? <Spinner className="w-4 h-4" /> : null}
                  </div>
                  {dnsError ? <p className="text-xs text-destructive mb-2">{dnsError}</p> : null}
                  <div className="overflow-x-auto rounded-xl border border-border/60">
                    <table className="premium-table">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Name</th>
                          <th>Value</th>
                          <th>TTL</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {dns.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-xs text-muted-foreground">
                              No records
                            </td>
                          </tr>
                        ) : (
                          dns.map((record) => (
                            <tr key={`${record.type}-${record.name}-${recordValue(record)}`}>
                              <td className="font-mono text-xs">{record.type}</td>
                              <td className="font-mono text-xs">{record.name}</td>
                              <td className="font-mono text-xs">{recordValue(record)}</td>
                              <td className="font-mono text-xs">{record.ttl || '-'}</td>
                              <td>
                                <button
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => removeDnsRecord(record)}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-3">
                    <select
                      className="form-select"
                      value={dnsForm.type}
                      onChange={(event) => setDnsForm((prev) => ({ ...prev, type: event.target.value }))}
                    >
                      {['A', 'AAAA', 'CNAME', 'TXT', 'MX', 'NS'].map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    <Input
                      placeholder="Name"
                      value={dnsForm.name}
                      onChange={(event) => setDnsForm((prev) => ({ ...prev, name: event.target.value }))}
                    />
                    <Input
                      className="md:col-span-2"
                      placeholder="Value"
                      value={dnsForm.value}
                      onChange={(event) => setDnsForm((prev) => ({ ...prev, value: event.target.value }))}
                    />
                    <Button size="sm" onClick={addDnsRecord} disabled={!dnsForm.value.trim() || dnsLoading}>
                      <Plus className="w-4 h-4 mr-2" /> Add
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Not in the registrar account. Link it to a client to track renewal.
              </p>
            )}
          </div>
        ) : null}
      </BlurDialog>
    </div>
  )
}
