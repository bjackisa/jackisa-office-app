import { listDomains, SpaceshipError } from '@/lib/spaceship/client'
import { errorResponse, requireCompanyMember } from '@/lib/spaceship/guard'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const companyId = params.get('company_id')
  if (!companyId) return errorResponse(400, 'company_id is required')
  const guard = await requireCompanyMember(request, companyId)
  if (!guard.ok) return errorResponse(guard.status, guard.error)

  try {
    const take = Math.min(Number(params.get('take') || 100), 100)
    const skip = Math.max(Number(params.get('skip') || 0), 0)
    const domains = await listDomains(take, skip)
    return Response.json({ ok: true, domains })
  } catch (error) {
    if (error instanceof SpaceshipError) return errorResponse(error.status, error.detail)
    return errorResponse(502, 'Could not reach Spaceship')
  }
}
