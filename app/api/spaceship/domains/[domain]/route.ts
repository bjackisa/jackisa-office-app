import { getDomain, SpaceshipError } from '@/lib/spaceship/client'
import { errorResponse, isValidDomain, requireCompanyMember } from '@/lib/spaceship/guard'

export async function GET(request: Request, { params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params
  const companyId = new URL(request.url).searchParams.get('company_id')
  if (!companyId) return errorResponse(400, 'company_id is required')
  const guard = await requireCompanyMember(request, companyId)
  if (!guard.ok) return errorResponse(guard.status, guard.error)
  if (!isValidDomain(domain)) return errorResponse(400, 'Invalid domain')

  try {
    const record = await getDomain(domain.toLowerCase())
    return Response.json({ ok: true, domain: record })
  } catch (error) {
    if (error instanceof SpaceshipError) return errorResponse(error.status, error.detail)
    return errorResponse(502, 'Could not reach Spaceship')
  }
}
