'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { CheckCircle2, XCircle, Search, AlertCircle } from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'

interface CheckResult {
  availability?: { result?: string; premiumPricing?: unknown[] }
  pricing?: {
    suggestedUgx?: number | null
    renew?: number | null
    icannUsd?: number | null
    vatPercent?: number | null
    priceExVat?: number | null
  }
  tracked?: { customer_name?: string | null; expires_at?: string | null; status?: string | null } | null
  registrar?: { expirationDate?: string; lifecycleStatus?: string; autoRenew?: boolean } | null
}

export default function DomainCheck({
  companyId,
  domain,
  currency = 'UGX',
  onChange,
  onPickPrice,
}: {
  companyId: string
  domain: string
  currency?: string
  onChange: (value: string) => void
  onPickPrice?: (price: number) => void
}) {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [result, setResult] = useState<CheckResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const check = async () => {
    const value = domain.trim().toLowerCase()
    if (!value) return
    setState('loading')
    setError(null)
    setResult(null)

    const { data } = await supabase.auth.getSession()
    const response = await fetch(
      `/api/spaceship/check?company_id=${encodeURIComponent(companyId)}&domain=${encodeURIComponent(value)}`,
      { headers: { Authorization: `Bearer ${data.session?.access_token || ''}` } }
    )
    const payload = await response.json().catch(() => ({}))

    if (!response.ok || !payload.ok) {
      setState('error')
      setError(payload.error || 'Check failed')
      return
    }

    setResult(payload)
    setState('done')
    if (payload.pricing?.suggestedUgx) onPickPrice?.(payload.pricing.suggestedUgx)
  }

  const status = result?.availability?.result
  const available = status === 'available'
  const tracked = result?.tracked

  return (
    <div className="space-y-1.5">
      <div className="flex gap-2">
        <Input
          className="text-xs"
          placeholder="clientdomain.com"
          value={domain}
          onChange={(event) => {
            onChange(event.target.value)
            setState('idle')
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={check}
          disabled={state === 'loading' || !domain.trim()}
        >
          {state === 'loading' ? <Spinner className="w-3.5 h-3.5" /> : <Search className="w-3.5 h-3.5" />}
        </Button>
      </div>

      {state === 'done' && result ? (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className={`badge ${available ? 'badge-success' : status === 'taken' ? 'badge-danger' : 'badge-warning'}`}>
            {available ? (
              <CheckCircle2 className="w-3 h-3 mr-1" />
            ) : status === 'taken' ? (
              <XCircle className="w-3 h-3 mr-1" />
            ) : (
              <AlertCircle className="w-3 h-3 mr-1" />
            )}
            {status || 'unknown'}
          </span>
          {result.pricing?.suggestedUgx ? (
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => onPickPrice?.(Number(result.pricing?.suggestedUgx || 0))}
            >
              {formatMoney(result.pricing.suggestedUgx, currency)}
            </button>
          ) : null}
          {result.pricing?.suggestedUgx ? (
            <span className="text-muted-foreground/70">
              {result.pricing.icannUsd ? `ICANN USD ${result.pricing.icannUsd.toFixed(2)}` : 'No ICANN fee'}
              {result.pricing.vatPercent ? ` · ${result.pricing.vatPercent}% VAT included` : ''}
            </span>
          ) : null}
          {tracked ? (
            <span className="text-muted-foreground">
              {tracked.customer_name || 'Tracked'}
              {tracked.expires_at ? ` · ${tracked.expires_at}` : ''}
            </span>
          ) : null}
          {result.registrar?.expirationDate ? (
            <span className="text-muted-foreground">Registrar · {result.registrar.expirationDate.slice(0, 10)}</span>
          ) : null}
        </div>
      ) : null}

      {state === 'error' ? <p className="text-[11px] text-destructive">{error}</p> : null}
    </div>
  )
}
