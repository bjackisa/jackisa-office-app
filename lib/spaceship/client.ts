const BASE = process.env.SPACESHIP_API_BASE || 'https://spaceship.dev/api/v1'

export function spaceshipConfigured(): boolean {
  return Boolean(process.env.SPACESHIP_API_KEY && process.env.SPACESHIP_API_SECRET)
}

export class SpaceshipError extends Error {
  status: number
  detail: string

  constructor(status: number, detail: string) {
    super(detail)
    this.name = 'SpaceshipError'
    this.status = status
    this.detail = detail
  }
}

export interface SpaceshipDomain {
  name: string
  unicodeName?: string
  isPremium?: boolean
  autoRenew?: boolean
  registrationDate?: string
  expirationDate?: string
  lifecycleStatus?: string
  verificationStatus?: string
  eppStatuses?: string[]
  suspensions?: unknown[]
  privacyProtection?: { level?: string; contactForm?: boolean }
  nameservers?: { provider?: string; hosts?: string[] }
  contacts?: Record<string, unknown>
}

export interface DomainAvailability {
  domain: string
  result: string
  premiumPricing?: Array<Record<string, unknown>>
}

interface PricePeriod {
  period?: { value?: number; unit?: string }
  priceInDefaultCurrency?: {
    finalPrice?: { amount?: string; currency?: string }
    regularPrice?: { amount?: string; currency?: string }
  }
}

export interface TldPricing {
  tld: string
  prices?: {
    register?: PricePeriod[]
    renew?: PricePeriod[]
    transfer?: PricePeriod[]
  }
}

export interface DnsRecord {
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
  flag?: number
  tag?: string
  [key: string]: unknown
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!spaceshipConfigured()) {
    throw new SpaceshipError(503, 'Spaceship is not configured')
  }

  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'X-Api-Key': String(process.env.SPACESHIP_API_KEY),
      'X-Api-Secret': String(process.env.SPACESHIP_API_SECRET),
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  })

  const text = await response.text()
  const payload = text ? safeJson(text) : null

  if (!response.ok) {
    const detail =
      (payload && (payload.detail || payload.message)) || `Spaceship request failed (${response.status})`
    throw new SpaceshipError(response.status, String(detail))
  }

  return (payload ?? ({} as T)) as T
}

function safeJson(text: string): any {
  try {
    return JSON.parse(text)
  } catch {
    return { detail: text.slice(0, 300) }
  }
}

export async function listDomains(take = 100, skip = 0): Promise<SpaceshipDomain[]> {
  const data = await request<{ items?: SpaceshipDomain[] }>(`/domains?take=${take}&skip=${skip}`)
  return data.items || []
}

export async function getDomain(domain: string): Promise<SpaceshipDomain> {
  return request<SpaceshipDomain>(`/domains/${encodeURIComponent(domain)}`)
}

export async function checkDomain(domain: string): Promise<DomainAvailability> {
  return request<DomainAvailability>(`/domains/${encodeURIComponent(domain)}/available`)
}

export async function getTldPricing(tld: string): Promise<TldPricing> {
  return request<TldPricing>(`/tlds/${encodeURIComponent(tld)}/pricing`)
}

export async function getDnsRecords(domain: string, take = 500): Promise<DnsRecord[]> {
  const data = await request<{ items?: DnsRecord[] }>(`/dns/records/${encodeURIComponent(domain)}?take=${take}&skip=0`)
  return data.items || []
}

export async function saveDnsRecords(domain: string, items: DnsRecord[]): Promise<void> {
  await request(`/dns/records/${encodeURIComponent(domain)}`, {
    method: 'PUT',
    body: JSON.stringify({ force: true, items }),
  })
}

export async function deleteDnsRecords(domain: string, items: Array<{ type: string; name: string }>): Promise<void> {
  await request(`/dns/records/${encodeURIComponent(domain)}`, {
    method: 'DELETE',
    body: JSON.stringify(items),
  })
}

export async function setAutoRenew(domain: string, isEnabled: boolean): Promise<void> {
  await request(`/domains/${encodeURIComponent(domain)}/autorenew`, {
    method: 'PUT',
    body: JSON.stringify({ isEnabled }),
  })
}
