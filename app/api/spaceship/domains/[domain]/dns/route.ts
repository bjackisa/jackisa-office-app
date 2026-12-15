import {
  deleteDnsRecords,
  getDnsRecords,
  saveDnsRecords,
  SpaceshipError,
  type DnsRecord,
} from '@/lib/spaceship/client'
import { errorResponse, isValidDomain, requireCompanyMember } from '@/lib/spaceship/guard'

async function context(request: Request, params: Promise<{ domain: string }>) {
  const { domain } = await params
  const companyId = new URL(request.url).searchParams.get('company_id')
  if (!companyId) return { error: errorResponse(400, 'company_id is required') }
  const guard = await requireCompanyMember(request, companyId)
  if (!guard.ok) return { error: errorResponse(guard.status, guard.error) }
  if (!isValidDomain(domain)) return { error: errorResponse(400, 'Invalid domain') }
  return { domain: domain.toLowerCase() }
}

export async function GET(request: Request, { params }: { params: Promise<{ domain: string }> }) {
  const ctx = await context(request, params)
  if ('error' in ctx) return ctx.error

  try {
    const records = await getDnsRecords(ctx.domain)
    return Response.json({ ok: true, records })
  } catch (error) {
    if (error instanceof SpaceshipError) return errorResponse(error.status, error.detail)
    return errorResponse(502, 'Could not reach Spaceship')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ domain: string }> }) {
  const ctx = await context(request, params)
  if ('error' in ctx) return ctx.error

  try {
    const body = (await request.json()) as { items?: DnsRecord[] }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return errorResponse(400, 'Add at least one record')
    }
    await saveDnsRecords(ctx.domain, body.items)
    const records = await getDnsRecords(ctx.domain)
    return Response.json({ ok: true, records })
  } catch (error) {
    if (error instanceof SpaceshipError) return errorResponse(error.status, error.detail)
    return errorResponse(502, 'Could not reach Spaceship')
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ domain: string }> }) {
  const ctx = await context(request, params)
  if ('error' in ctx) return ctx.error

  try {
    const body = (await request.json()) as { items?: Array<{ type: string; name: string }> }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return errorResponse(400, 'Choose a record')
    }
    await deleteDnsRecords(ctx.domain, body.items)
    const records = await getDnsRecords(ctx.domain)
    return Response.json({ ok: true, records })
  } catch (error) {
    if (error instanceof SpaceshipError) return errorResponse(error.status, error.detail)
    return errorResponse(502, 'Could not reach Spaceship')
  }
}
