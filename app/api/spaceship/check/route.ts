import {
  checkDomain,
  getDomain,
  getTldPricing,
  spaceshipConfigured,
  SpaceshipError,
  type SpaceshipDomain,
  type TldPricing,
} from '@/lib/spaceship/client'
import { errorResponse, isValidDomain, requireCompanyMember } from '@/lib/spaceship/guard'

const FX_RATE = 4600
const MARKUP_PERCENT = 2
const VAT_PERCENT = 18
const LEGACY_GTLDS = new Set(['com', 'net', 'org', 'info', 'biz'])
const CC_TLDS = new Set(['io', 'co'])

function icannFee(tld: string): number {
  if (CC_TLDS.has(tld)) return 0
  return LEGACY_GTLDS.has(tld) ? 0.18 : 0.25
}

function finalPrice(pricing: TldPricing | null, kind: 'register' | 'renew' | 'transfer'): number | null {
  const entry = pricing?.prices?.[kind]?.[0]?.priceInDefaultCurrency?.finalPrice
  if (!entry?.amount) return null
  const value = Number(entry.amount)
  return Number.isFinite(value) ? value : null
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const companyId = params.get('company_id')
  if (!companyId) return errorResponse(400, 'company_id is required')
  const guard = await requireCompanyMember(request, companyId)
  if (!guard.ok) return errorResponse(guard.status, guard.error)

  const domain = String(params.get('domain') || '').trim().toLowerCase()
  if (!isValidDomain(domain)) return errorResponse(400, 'Enter a valid domain')
  if (!spaceshipConfigured()) return errorResponse(503, 'Spaceship is not connected')

  const tld = domain.split('.').pop() || ''

  try {
    const [availability, pricing, tracked, registrar] = await Promise.all([
      checkDomain(domain),
      getTldPricing(tld).catch(() => null),
      guard.supabase
        .from('domain_overview')
        .select('id, domain, status, expires_at, auto_renew, customer_name, invoice_number')
        .eq('company_id', companyId)
        .eq('domain', domain)
        .maybeSingle(),
      getDomain(domain).catch(() => null),
    ])

    const renew = finalPrice(pricing, 'renew')
    const register = finalPrice(pricing, 'register')
    const transfer = finalPrice(pricing, 'transfer')
    const icannUsd = icannFee(tld)
    const costUgx = renew ? Math.round((renew + icannUsd) * FX_RATE) : null
    const priceExVat = costUgx ? Math.round(costUgx * (1 + MARKUP_PERCENT / 100)) : null
    const suggestedUgx = priceExVat
      ? Math.ceil((priceExVat * (1 + VAT_PERCENT / 100)) / 1000) * 1000
      : null

    return Response.json({
      ok: true,
      domain,
      availability,
      pricing: {
        currency: 'USD',
        register,
        renew,
        transfer,
        fxRate: FX_RATE,
        markupPercent: MARKUP_PERCENT,
        vatPercent: VAT_PERCENT,
        icannUsd,
        costUgx,
        priceExVat,
        suggestedUgx,
      },
      tracked: tracked.data || null,
      registrar: (registrar as SpaceshipDomain | null) || null,
    })
  } catch (error) {
    if (error instanceof SpaceshipError) return errorResponse(error.status, error.detail)
    return errorResponse(502, 'Could not reach Spaceship')
  }
}
