'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import {
  Percent, RefreshCw, Save, Smartphone, Wallet, Plus, ShieldCheck,
} from 'lucide-react'

type Setting = {
  id?: string
  company_id: string | null
  peer: string
  display_name?: string
  site_code: string
  settlement_code: string
  commission_bps: number
  payout_rail: 'mm' | 'gwallet'
  payout_msisdn?: string | null
  payout_wallet_email?: string | null
  payout_name?: string | null
  payout_destination_set?: boolean
  is_internal: boolean
  is_active: boolean
  updated_at?: string
}

type Company = { id: string; name: string; email: string | null; kind: string | null }

type Draft = Omit<Setting, 'company_id' | 'updated_at'>

async function authedFetch(body: any) {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch('/api/admin/commissions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session?.access_token || ''}`,
    },
    body: JSON.stringify(body),
  })
  return res.json()
}

function percent(bps: number) {
  return `${(Number(bps || 0) / 100).toFixed(2)}%`
}

const EMPTY_ADD = {
  company_id: '',
  display_name: '',
  peer: '',
  site_code: '',
  settlement_code: '',
  commission_bps: 250,
  payout_rail: 'mm' as 'mm' | 'gwallet',
  payout_msisdn: '',
  payout_wallet_email: '',
  payout_name: '',
  is_internal: false,
  is_active: true,
}

/**
 * Store commission console. Super-admin only. Each selling website has its own
 * rate; 250 bps is 2.5 percent. Mobile money is the default payout rail and a
 * JPesa wallet is the fallback. The hub is the execution authority, so the
 * office writes there first and mirrors the result locally.
 */
export default function CommissionsPage() {
  const [settings, setSettings] = useState<Setting[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [add, setAdd] = useState({ ...EMPTY_ADD })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const res = await authedFetch({ action: 'list' })
    if (!res.ok) {
      setError(res.error || 'Could not load commission settings')
      setLoading(false)
      return
    }
    const rows: Setting[] = res.settings || []
    setSettings(rows)
    setCompanies(res.companies || [])
    setWarning(res.warning || null)
    setDrafts(Object.fromEntries(rows.map((row) => [row.peer, {
      peer: row.peer,
      display_name: row.display_name || '', 
      site_code: row.site_code,
      settlement_code: row.settlement_code,
      commission_bps: Number(row.commission_bps || 0),
      payout_rail: row.payout_rail || 'mm',
      payout_msisdn: row.payout_msisdn || '',
      payout_wallet_email: row.payout_wallet_email || '',
      payout_name: row.payout_name || '',
      is_internal: Boolean(row.is_internal),
      is_active: row.is_active !== false,
    }])))
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const companyById = useMemo(
    () => new Map(companies.map((company) => [company.id, company])),
    [companies]
  )

  const configuredIds = useMemo(
    () => new Set(settings.map((row) => row.company_id)),
    [settings]
  )

  const setDraft = (peer: string, patch: Partial<Draft>) => {
    setDrafts((prev) => ({ ...prev, [peer]: { ...prev[peer], ...patch } }))
  }

  const save = async (setting: Setting) => {
    const draft = drafts[setting.peer]
    if (!draft) return
    setBusy(setting.peer)
    setError(null)
    setNotice(null)
    const res = await authedFetch({
      action: 'upsert',
      company_id: setting.company_id,
      ...draft,
      display_name: companyById.get(setting.company_id || '')?.name || draft.display_name || setting.peer,
    })
    if (!res.ok) setError(res.error || 'Could not save the setting')
    else setNotice(`${companyById.get(setting.company_id || '')?.name || setting.peer} updated. New sales use the new rate.`)
    setBusy(null)
    await load()
  }

  const create = async () => {
    if (!add.peer) {
      setError('Enter the website peer key')
      return
    }
    setBusy('new')
    setError(null)
    setNotice(null)
    const res = await authedFetch({
      action: 'upsert',
      company_id: add.company_id || null,
      display_name: add.display_name || add.peer,
      peer: add.peer,
      site_code: add.site_code || add.peer,
      settlement_code: add.settlement_code || add.peer,
      commission_bps: add.commission_bps,
      payout_rail: add.payout_rail,
      payout_msisdn: add.payout_msisdn,
      payout_wallet_email: add.payout_wallet_email,
      payout_name: add.payout_name,
      is_internal: add.is_internal,
      is_active: add.is_active,
    })
    if (!res.ok) setError(res.error || 'Could not add the website')
    else {
      setNotice('Website configured. New sales use the new rate.')
      setAdd({ ...EMPTY_ADD })
      setAddOpen(false)
    }
    setBusy(null)
    await load()
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Percent className="w-6 h-6 text-primary" /> Store Commissions
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Set the commission for each selling website. The default is 2.5 percent of the net after VAT,
            delivery, other costs and the mobile-money fee. Mobile money is the default payout rail.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading || busy !== null}>
          <RefreshCw className="w-4 h-4 mr-2" /> Refresh
        </Button>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-destructive/20 bg-destructive/[0.06] p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      {warning && (
        <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4 text-sm text-amber-700">
          {warning}
        </div>
      )}
      {notice && (
        <div className="mb-5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20"><Spinner /></div>
      ) : (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Configured websites</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  The rate is snapshotted when a sale is accrued. Changing it never rewrites an old settlement.
                </p>
              </div>
              <Button size="sm" onClick={() => setAddOpen((v) => !v)}>
                <Plus className="w-4 h-4 mr-2" /> Add website
              </Button>
            </div>

            {settings.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No websites are configured yet. Add one to start collecting commission.
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {settings.map((setting) => {
                  const draft = drafts[setting.peer]
                  const company = setting.company_id ? companyById.get(setting.company_id) : undefined
                  if (!draft) return null
                  return (
                    <div key={setting.peer} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                      <div className="lg:col-span-3">
                        <p className="text-sm font-semibold text-foreground">{company?.name || setting.display_name || setting.peer}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{company?.email || 'Standalone website'}</p>
                        <p className="text-[11px] text-muted-foreground/70 mt-1 font-mono">{setting.peer} · {setting.settlement_code}</p>
                      </div>

                      <div className="lg:col-span-2">
                        <label className="text-[11px] text-muted-foreground">Commission %</label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step={0.01}
                          value={(Number(draft.commission_bps || 0) / 100).toString()}
                          onChange={(e) => setDraft(setting.peer, {
                            commission_bps: Math.round(Number(e.target.value || 0) * 100),
                          })}
                        />
                      </div>

                      <div className="lg:col-span-3">
                        <label className="text-[11px] text-muted-foreground">Payout rail</label>
                        <select
                          className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                          value={draft.payout_rail}
                          onChange={(e) => setDraft(setting.peer, {
                            payout_rail: e.target.value as 'mm' | 'gwallet',
                          })}
                        >
                          <option value="mm">Mobile money (default)</option>
                          <option value="gwallet">JPesa wallet (fallback)</option>
                        </select>
                      </div>

                      <div className="lg:col-span-2">
                        <label className="text-[11px] text-muted-foreground">Status</label>
                        <label className="flex items-center gap-2 h-10 text-sm text-foreground">
                          <input
                            type="checkbox"
                            checked={draft.is_active}
                            onChange={(e) => setDraft(setting.peer, { is_active: e.target.checked })}
                          />
                          Active
                        </label>
                      </div>

                      <div className="lg:col-span-2 flex justify-end">
                        <Button onClick={() => save(setting)} disabled={busy !== null}>
                          {busy === setting.peer ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4 mr-2" />}
                          Save
                        </Button>
                      </div>

                      <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[11px] text-muted-foreground">Payout mobile number</label>
                          <Input
                            placeholder="2567..."
                            value={draft.payout_msisdn || ''}
                            onChange={(e) => setDraft(setting.peer, { payout_msisdn: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-muted-foreground">JPesa wallet email (fallback)</label>
                          <Input
                            placeholder="client@example.com"
                            value={draft.payout_wallet_email || ''}
                            onChange={(e) => setDraft(setting.peer, { payout_wallet_email: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-muted-foreground">Payout account name</label>
                          <Input
                            placeholder="Account holder"
                            value={draft.payout_name || ''}
                            onChange={(e) => setDraft(setting.peer, { payout_name: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="lg:col-span-12 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Smartphone className="w-3.5 h-3.5" /> {draft.payout_rail === 'mm' ? 'Mobile money' : 'JPesa wallet'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" /> {percent(draft.commission_bps)} of net
                        </span>
                        {setting.is_internal && <span className="text-amber-600">Internal website</span>}
                        <span className={setting.payout_destination_set ? 'text-emerald-600' : 'text-amber-600'}>
                          {setting.payout_destination_set ? 'Payout destination configured' : 'Payout destination missing'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {addOpen && (
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-foreground mb-1">Add a selling website</h2>
              <p className="text-xs text-muted-foreground mb-4">
                The peer key must match the site's hub identity. OEI uses `officeessentialinteriors`; Zuli uses `zuli`.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select
                  className="h-10 rounded-md border border-border bg-background px-3 text-sm"
                  value={add.company_id}
                  onChange={(e) => setAdd({ ...add, company_id: e.target.value })}
                >
                  <option value="">No company link (website only)</option>
                  {companies.filter((company) => !configuredIds.has(company.id)).map((company) => (
                    <option key={company.id} value={company.id}>{company.name}</option>
                  ))}
                </select>
                <Input placeholder="Website name" value={add.display_name} onChange={(e) => setAdd({ ...add, display_name: e.target.value })} />
                <Input placeholder="peer (e.g. zuli)" value={add.peer} onChange={(e) => setAdd({ ...add, peer: e.target.value.toLowerCase() })} />
                <Input placeholder="settlement code (e.g. ZULI)" value={add.settlement_code} onChange={(e) => setAdd({ ...add, settlement_code: e.target.value.toUpperCase() })} />
                <Input placeholder="site code (defaults to peer)" value={add.site_code} onChange={(e) => setAdd({ ...add, site_code: e.target.value })} />
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  placeholder="Commission %"
                  value={(Number(add.commission_bps || 0) / 100).toString()}
                  onChange={(e) => setAdd({ ...add, commission_bps: Math.round(Number(e.target.value || 0) * 100) })}
                />
                <select
                  className="h-10 rounded-md border border-border bg-background px-3 text-sm"
                  value={add.payout_rail}
                  onChange={(e) => setAdd({ ...add, payout_rail: e.target.value as 'mm' | 'gwallet' })}
                >
                  <option value="mm">Mobile money (default)</option>
                  <option value="gwallet">JPesa wallet (fallback)</option>
                </select>
                <Input placeholder="Payout mobile number" value={add.payout_msisdn} onChange={(e) => setAdd({ ...add, payout_msisdn: e.target.value })} />
                <Input placeholder="JPesa wallet email (fallback)" value={add.payout_wallet_email} onChange={(e) => setAdd({ ...add, payout_wallet_email: e.target.value })} />
                <Input placeholder="Payout account name" value={add.payout_name} onChange={(e) => setAdd({ ...add, payout_name: e.target.value })} />
              </div>
              <div className="flex items-center justify-between mt-4">
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input type="checkbox" checked={add.is_internal} onChange={(e) => setAdd({ ...add, is_internal: e.target.checked })} />
                  Internal website (zero commission)
                </label>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setAddOpen(false)} disabled={busy !== null}>Cancel</Button>
                  <Button onClick={create} disabled={busy !== null}>
                    {busy === 'new' ? <Spinner className="w-4 h-4" /> : <Plus className="w-4 h-4 mr-2" />}
                    Add website
                  </Button>
                </div>
              </div>
            </Card>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-4 flex gap-3">
              <Smartphone className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">Mobile money is the default</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Client payouts go to the approved mobile number with `debit mm`. A JPesa wallet is used only
                  when the client has no approved number.
                </p>
              </div>
            </Card>
            <Card className="p-4 flex gap-3">
              <Wallet className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">Per website, not global</p>
                <p className="text-xs text-muted-foreground mt-1">
                  OEI and Zuli default to 250 bps. Jackisa Office is internal at 0 bps. Any future website
                  gets its own row here.
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
