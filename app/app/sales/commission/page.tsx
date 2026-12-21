'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/hooks/useAuth'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Building2, Eye, Pencil, Percent, Plus, RefreshCw, Smartphone, Wallet,
} from 'lucide-react'

type Setting = {
  id?: string
  company_id: string | null
  peer: string
  display_name?: string
  site_code: string
  settlement_code?: string
  commission_bps: number
  commission_vat_bps?: number
  commission_vat_inclusive?: boolean
  payout_rail: 'mm' | 'gwallet' | 'none'
  payout_msisdn?: string | null
  payout_wallet_email?: string | null
  payout_name?: string | null
  payout_destination_set?: boolean
  is_internal: boolean
  is_active: boolean
  updated_at?: string
}

type Editor = {
  isNew: boolean
  peer: string
  display_name: string
  commission_bps: number
  payout_rail: 'mm' | 'gwallet' | 'none'
  payout_msisdn: string
  payout_wallet_email: string
  payout_name: string
  is_internal: boolean
  is_active: boolean
}

async function authedFetch(body: Record<string, unknown>) {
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

function phone(value?: string | null) {
  const digits = String(value || '').replace(/\D/g, '')
  if (!digits) return ''
  return digits.length > 9
    ? `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`
    : digits
}

function destination(row: Setting) {
  if (row.payout_rail === 'none') return ''
  return row.payout_rail === 'gwallet'
    ? row.payout_wallet_email || ''
    : row.payout_msisdn || ''
}

function initials(value: string) {
  return value.split(/\s+/).map((part) => part[0]).join('').toUpperCase().slice(0, 2)
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 py-2 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-right text-sm text-foreground ${mono ? 'font-mono' : ''}`}>{value || '-'}</span>
    </div>
  )
}

const EMPTY_EDITOR: Editor = {
  isNew: true,
  peer: '',
  display_name: '',
  commission_bps: 250,
  payout_rail: 'mm',
  payout_msisdn: '',
  payout_wallet_email: '',
  payout_name: '',
  is_internal: false,
  is_active: true,
}

export default function CommissionsPage() {
  const { company } = useAuth()
  const [settings, setSettings] = useState<Setting[]>([])
  const [hub, setHub] = useState<Setting[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editorError, setEditorError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [viewing, setViewing] = useState<Setting | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const res = await authedFetch({ action: 'list' })
    if (!res.ok) {
      setError(res.error || 'Could not load commission settings')
      setLoading(false)
      return
    }
    setSettings(res.settings || [])
    setHub(res.hub || [])
    setWarning(res.warning || null)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const rows = useMemo(() => {
    const merged = new Map<string, Setting>()
    for (const row of settings) merged.set(row.peer, row)
    for (const row of hub) {
      const current = merged.get(row.peer)
      merged.set(row.peer, {
        ...(current || { company_id: null, site_code: row.peer }),
        ...row,
      } as Setting)
    }
    return [...merged.values()].sort((a, b) => {
      if (a.is_internal !== b.is_internal) return a.is_internal ? 1 : -1
      return (a.display_name || a.peer).localeCompare(b.display_name || b.peer)
    })
  }, [settings, hub])

  const openCreate = () => {
    setEditorError(null)
    setEditor({ ...EMPTY_EDITOR })
  }

  const openEdit = (row: Setting) => {
    setEditorError(null)
    setEditor({
      isNew: false,
      peer: row.peer,
      display_name: row.display_name || '',
      commission_bps: Number(row.commission_bps || 0),
      payout_rail: row.payout_rail || 'mm',
      payout_msisdn: row.payout_msisdn || '',
      payout_wallet_email: row.payout_wallet_email || '',
      payout_name: row.payout_name || '',
      is_internal: Boolean(row.is_internal),
      is_active: row.is_active !== false,
    })
  }

  const update = (patch: Partial<Editor>) => {
    setEditor((current) => current ? { ...current, ...patch } : current)
  }

  const save = async () => {
    if (!editor) return
    if (!editor.display_name.trim()) {
      setEditorError('Display name is required')
      return
    }
    setSaving(true)
    setEditorError(null)
    const res = await authedFetch({
      action: 'upsert',
      company_id: company?.id || null,
      peer: editor.peer,
      display_name: editor.display_name || editor.peer,
      commission_bps: editor.commission_bps,
      payout_rail: editor.payout_rail,
      payout_msisdn: editor.payout_msisdn,
      payout_wallet_email: editor.payout_wallet_email,
      payout_name: editor.payout_name,
      is_internal: editor.is_internal,
      is_active: editor.is_active,
    })
    if (!res.ok) {
      setEditorError(res.error || 'Could not save the website')
      setSaving(false)
      return
    }
    setSaving(false)
    setEditor(null)
    await load()
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Percent className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Store Commissions</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add website
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-destructive/20 bg-destructive/[0.06] px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {warning && (
        <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3 text-sm text-amber-700">
          {warning}
        </div>
      )}

      <Card className="overflow-hidden border-border/60 shadow-sm">
        <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">Websites</h2>
            <Badge variant="secondary">{rows.length}</Badge>
          </div>
          <Button variant="ghost" size="sm" onClick={load} disabled={loading || saving}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20"><Spinner /></div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <Building2 className="w-8 h-8 text-muted-foreground/40" />
            <Button variant="outline" size="sm" onClick={openCreate}>
              <Plus className="w-4 h-4" /> Add website
            </Button>
          </div>
        ) : (
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>Website</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Payout rail</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right"> </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const name = row.display_name || row.peer
                const dest = destination(row)
                return (
                  <TableRow key={row.peer}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-xs font-semibold">
                          {initials(name)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">{name}</p>
                          <p className="text-xs text-muted-foreground font-mono truncate">{row.peer}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-foreground">{percent(row.commission_bps)}</span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        {row.payout_rail === 'none'
                          ? <Percent className="w-4 h-4" />
                          : row.payout_rail === 'gwallet'
                            ? <Wallet className="w-4 h-4" />
                            : <Smartphone className="w-4 h-4" />}
                        {row.payout_rail === 'none' ? 'No payout' : row.payout_rail === 'gwallet' ? 'JPesa wallet' : 'Mobile money'}
                      </span>
                    </TableCell>
                    <TableCell>
                      {row.payout_rail === 'none' ? (
                        <span className="text-sm text-muted-foreground">Commission only</span>
                      ) : dest ? (
                        <span className="text-sm text-foreground">
                          {row.payout_rail === 'gwallet' ? dest : phone(dest)}
                        </span>
                      ) : (
                        <span className="text-sm text-amber-600">Not set</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="secondary"
                          className={row.is_active
                            ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20'
                            : 'bg-muted text-muted-foreground border-border'}
                        >
                          {row.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        {row.is_internal && (
                          <Badge variant="secondary" className="bg-amber-500/10 text-amber-700 border-amber-500/20">
                            Internal
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setViewing(row)}>
                          <Eye className="w-4 h-4" /> View
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
                          <Pencil className="w-4 h-4" /> Edit
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={Boolean(editor)} onOpenChange={(open) => { if (!open) setEditor(null) }}>
        <DialogContent
          overlayClassName="bg-black/40 backdrop-blur-md"
          className="max-w-2xl p-0 gap-0 overflow-hidden border-border/60 shadow-2xl"
        >
          <DialogHeader className="px-6 py-5 border-b border-border/50">
            <DialogTitle>{editor?.isNew ? 'Add website' : 'Edit website'}</DialogTitle>
            <DialogDescription className="sr-only">
              {editor?.isNew ? 'Configure a selling website.' : 'Update website commission and payout settings.'}
            </DialogDescription>
          </DialogHeader>

          {editor && (
            <>
              <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
                {editorError && (
                  <div className="rounded-xl border border-destructive/20 bg-destructive/[0.06] px-3.5 py-2.5 text-sm text-destructive">
                    {editorError}
                  </div>
                )}

                <div>
                  <label className="text-xs font-medium text-muted-foreground">Display name</label>
                  <Input
                    className="mt-1.5"
                    value={editor.display_name}
                    onChange={(e) => update({ display_name: e.target.value })}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Commission</label>
                    <div className="relative mt-1.5">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={0.01}
                        className="pr-8"
                        value={(Number(editor.commission_bps || 0) / 100).toString()}
                        onChange={(e) => update({ commission_bps: Math.round(Number(e.target.value || 0) * 100) })}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Payout rail</label>
                    <select
                      className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                      value={editor.payout_rail}
                      onChange={(e) => update({ payout_rail: e.target.value as 'mm' | 'gwallet' | 'none' })}
                    >
                      <option value="mm">Mobile money</option>
                      <option value="gwallet">JPesa wallet</option>
                      <option value="none">No payout (commission only)</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Mobile number</label>
                    <Input
                      className="mt-1.5"
                      placeholder="2567..."
                      value={editor.payout_msisdn}
                      onChange={(e) => update({ payout_msisdn: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">JPesa wallet email</label>
                    <Input
                      className="mt-1.5"
                      placeholder="client@example.com"
                      value={editor.payout_wallet_email}
                      onChange={(e) => update({ payout_wallet_email: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground">Account name</label>
                  <Input
                    className="mt-1.5"
                    value={editor.payout_name}
                    onChange={(e) => update({ payout_name: e.target.value })}
                  />
                </div>

                <div className="flex items-center gap-8 pt-1">
                  <label className="flex items-center gap-2.5 text-sm text-foreground">
                    <Switch checked={editor.is_active} onCheckedChange={(checked) => update({ is_active: checked })} />
                    Active
                  </label>
                  <label className="flex items-center gap-2.5 text-sm text-foreground">
                    <Switch checked={editor.is_internal} onCheckedChange={(checked) => update({ is_internal: checked })} />
                    Internal
                  </label>
                </div>
              </div>

              <DialogFooter className="px-6 py-4 border-t border-border/50 bg-muted/20">
                <Button variant="outline" onClick={() => setEditor(null)} disabled={saving}>
                  Cancel
                </Button>
                <Button onClick={save} disabled={saving}>
                  {saving ? <Spinner className="w-4 h-4" /> : null}
                  Save
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(viewing)} onOpenChange={(open) => { if (!open) setViewing(null) }}>
        <DialogContent
          overlayClassName="bg-black/40 backdrop-blur-md"
          className="max-w-lg p-0 gap-0 overflow-hidden border-border/60 shadow-2xl"
        >
          <DialogHeader className="px-6 py-5 border-b border-border/50">
            <DialogTitle>{viewing?.display_name || viewing?.peer}</DialogTitle>
            <DialogDescription className="sr-only">Website commission details.</DialogDescription>
          </DialogHeader>

          {viewing && (
            <>
              <div className="px-6 py-4 max-h-[70vh] overflow-y-auto">
                <DetailRow label="Peer key" value={viewing.peer} mono />
                <DetailRow label="Site code" value={viewing.site_code || viewing.peer} mono />
                <DetailRow label="Settlement code" value={viewing.settlement_code || ''} mono />
                <DetailRow label="Commission" value={percent(viewing.commission_bps)} />
                <DetailRow
                  label="VAT"
                  value={`${percent(viewing.commission_vat_bps ?? 1800)} ${viewing.commission_vat_inclusive !== false ? 'inclusive' : 'exclusive'}`}
                />
                <DetailRow label="Payout rail" value={viewing.payout_rail === 'none' ? 'No payout (commission only)' : viewing.payout_rail === 'gwallet' ? 'JPesa wallet' : 'Mobile money'} />
                <DetailRow label="Mobile number" value={viewing.payout_msisdn ? phone(viewing.payout_msisdn) : ''} />
                <DetailRow label="JPesa wallet email" value={viewing.payout_wallet_email || ''} />
                <DetailRow label="Account name" value={viewing.payout_name || ''} />
                <DetailRow label="Company ID" value={viewing.company_id || ''} mono />
                <DetailRow label="Status" value={viewing.is_active ? 'Active' : 'Inactive'} />
                <DetailRow label="Internal" value={viewing.is_internal ? 'Yes' : 'No'} />
                <DetailRow
                  label="Updated"
                  value={viewing.updated_at ? new Date(viewing.updated_at).toLocaleString() : ''}
                />
              </div>

              <DialogFooter className="px-6 py-4 border-t border-border/50 bg-muted/20">
                <Button variant="outline" onClick={() => setViewing(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
