'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { CheckCircle2, XCircle, Search, AlertCircle } from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'

interface CheckResult {
  availability?: { result?: string }
  pricing?: { suggestedUgx?: number | null }
}

const LABELS: Record<string, string> = {
  available: 'Available',
  taken: 'Taken',
  unavailable: 'Taken',
  premium: 'Premium',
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
  onPickPrice?: (price: number, tld: string) => void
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
    const price = payload.pricing?.suggestedUgx
    if (price) onPickPrice?.(price, value.split('.').pop() || '')
  }

  const status = result?.availability?.result || ''
  const label = LABELS[status] || (status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown')
  const available = status === 'available'
  const price = result?.pricing?.suggestedUgx

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          className="text-xs"
          placeholder="example.com"
          value={domain}
          onChange={(event) => {
            onChange(event.target.value)
            setState('idle')
            setResult(null)
            setError(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              check()
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={check}
          disabled={state === 'loading' || !domain.trim()}
        >
          {state === 'loading' ? <Spinner className="h-3.5 w-3.5" /> : <Search className="h-3.5 w-3.5" />}
        </Button>
      </div>

      {state === 'done' ? (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className={`badge ${available ? 'badge-success' : status === 'taken' ? 'badge-danger' : 'badge-warning'}`}>
            {available ? (
              <CheckCircle2 className="mr-1 h-3 w-3" />
            ) : status === 'taken' ? (
              <XCircle className="mr-1 h-3 w-3" />
            ) : (
              <AlertCircle className="mr-1 h-3 w-3" />
            )}
            {label}
          </span>
          {available && price ? (
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => onPickPrice?.(price, domain.trim().toLowerCase().split('.').pop() || '')}
            >
              Use {formatMoney(price, currency)}
            </button>
          ) : null}
        </div>
      ) : null}

      {state === 'error' ? <p className="text-[11px] text-destructive">{error}</p> : null}
    </div>
  )
}
