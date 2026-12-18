'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiJson } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Package, Copy, Check, ExternalLink, Truck, RefreshCw, AlertCircle } from 'lucide-react'

type PlacementOrder = {
  order_id: number
  jforce_id: number
  ref: string
  status: 'to_place' | 'placed'
  jumia_order_ref: string
  customer: { name: string; phone: string; email: string }
  delivery: { method: string; district: string; city: string; street: string; landmark: string; note: string }
  items: { sku: string; title: string; qty: number; cost: number; url: string }[]
  expected: { jumia_cost: number; customer_paid: number; margin: number }
}

const money = (value: unknown) =>
  new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX', maximumFractionDigits: 0 }).format(
    Number(value || 0),
  )

export default function JumiaOrdersPage() {
  const [orders, setOrders] = useState<PlacementOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refs, setRefs] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState<number | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const data = await apiJson<{ ok: boolean; orders?: PlacementOrder[]; error?: string }>(
      '/api/integrations/jforce/placement',
    )
    if (data?.ok) {
      setOrders(data.orders || [])
    } else {
      setError(data?.error || 'Could not reach the store')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(key)
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1400)
    } catch {
      setError('Your browser blocked the clipboard. Select the text and copy manually.')
    }
  }

  const mark = async (order: PlacementOrder, action: 'placed' | 'delivered') => {
    setBusy(order.order_id)
    setError(null)
    const payload: Record<string, unknown> = { action, order_id: order.order_id }
    if (action === 'placed') payload.ref = (refs[order.order_id] || '').trim()

    const result = await apiJson<{ ok: boolean; message?: string; error?: string }>(
      '/api/integrations/jforce/placement',
      { method: 'POST', body: JSON.stringify(payload) },
    )
    if (!result?.ok) {
      setError(result?.error || result?.message || 'That did not go through')
    } else {
      setRefs((r) => ({ ...r, [order.order_id]: '' }))
      await load()
    }
    setBusy(null)
  }

  const rowsFor = (order: PlacementOrder) =>
    [
      ['Name', order.customer.name],
      ['Phone', order.customer.phone],
      ['District', order.delivery.district],
      ['City', order.delivery.city],
      ['Street', order.delivery.street],
      ['Landmark', order.delivery.landmark],
      ['Note', order.delivery.note],
    ].filter(([, value]) => String(value || '').trim() !== '') as [string, string][]

  const addressBlock = (order: PlacementOrder) =>
    rowsFor(order)
      .map(([label, value]) => `${label}: ${value}`)
      .join('\n')

  const waiting = orders.filter((o) => o.status === 'to_place')
  const placed = orders.filter((o) => o.status === 'placed')

  return (
    <div className="p-6 lg:p-8 max-w-[1300px] mx-auto animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Jumia orders</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Paid orders waiting to be bought on Jumia, cash on delivery
          </p>
        </div>
        <Button variant="outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <Card className="p-3 border-red-200 bg-red-50/80">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <p className="text-xs font-medium text-red-700">{error}</p>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Waiting</p>
          <p className="text-2xl font-bold">{waiting.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Placed</p>
          <p className="text-2xl font-bold">{placed.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Jumia cost waiting</p>
          <p className="text-2xl font-bold">
            {money(waiting.reduce((sum, o) => sum + Number(o.expected?.jumia_cost || 0), 0))}
          </p>
        </Card>
      </div>

      {loading && orders.length === 0 && (
        <Card className="p-16 text-center">
          <p className="text-sm text-muted-foreground">Loading the queue…</p>
        </Card>
      )}

      {!loading && orders.length === 0 && !error && (
        <Card className="p-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted/40 flex items-center justify-center mx-auto mb-4">
            <Package className="w-6 h-6 text-muted-foreground/25" />
          </div>
          <p className="text-sm text-muted-foreground font-medium">Nothing waiting to be placed</p>
          <p className="text-xs text-muted-foreground mt-1">
            A paid order appears here as soon as it is recorded on jackisa.com.
          </p>
        </Card>
      )}

      <div className="space-y-4">
        {orders.map((order) => (
          <Card key={order.order_id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{order.ref}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full ${
                      order.status === 'placed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {order.status === 'placed' ? 'placed' : 'to place'}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {order.delivery.method === 'pickup' ? 'pickup' : 'delivery'}
                  </span>
                </div>
                {order.status === 'placed' && order.jumia_order_ref && (
                  <p className="text-xs text-muted-foreground mt-1">Jumia {order.jumia_order_ref}</p>
                )}
              </div>
              <div className="text-xs text-right text-muted-foreground">
                <div>
                  Jumia cost <span className="font-semibold text-foreground">{money(order.expected.jumia_cost)}</span>
                </div>
                <div>
                  customer paid {money(order.expected.customer_paid)} · margin{' '}
                  <span className="font-semibold text-emerald-600">{money(order.expected.margin)}</span>
                </div>
              </div>
            </div>

            <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {rowsFor(order).map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-2 text-sm border-b border-border/40 py-1">
                  <span className="text-muted-foreground text-xs w-20 shrink-0">{label}</span>
                  <span className="flex-1 truncate">{value}</span>
                  <button
                    type="button"
                    onClick={() => void copy(value, `${order.order_id}-${label}`)}
                    className="text-muted-foreground hover:text-foreground"
                    title={`Copy ${label}`}
                  >
                    {copied === `${order.order_id}-${label}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
              <div className="sm:col-span-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void copy(addressBlock(order), `${order.order_id}-all`)}
                >
                  {copied === `${order.order_id}-all` ? (
                    <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Copy address block
                </Button>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t space-y-1">
              {order.items.map((item) => (
                <div key={item.sku + item.title} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span className="truncate">{item.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="truncate">{item.title}</span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    × {item.qty} · {money(item.cost)}
                  </span>
                </div>
              ))}
            </div>

            {order.status === 'to_place' ? (
              <div className="mt-4 flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="Jumia order number"
                  value={refs[order.order_id] || ''}
                  onChange={(e) => setRefs((r) => ({ ...r, [order.order_id]: e.target.value }))}
                  className="sm:max-w-xs"
                />
                <Button
                  onClick={() => void mark(order, 'placed')}
                  disabled={busy === order.order_id || !(refs[order.order_id] || '').trim()}
                >
                  {busy === order.order_id ? 'Saving…' : 'Mark placed'}
                </Button>
              </div>
            ) : (
              <div className="mt-4">
                <Button
                  variant="outline"
                  onClick={() => void mark(order, 'delivered')}
                  disabled={busy === order.order_id}
                >
                  <Truck className="w-4 h-4 mr-2" />
                  {busy === order.order_id ? 'Saving…' : 'Mark delivered'}
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  )
}
