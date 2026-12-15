import { spaceshipConfigured } from '@/lib/spaceship/client'
import { errorResponse, requireCompanyMember } from '@/lib/spaceship/guard'

export async function GET(request: Request) {
  const companyId = new URL(request.url).searchParams.get('company_id')
  if (!companyId) return errorResponse(400, 'company_id is required')
  const guard = await requireCompanyMember(request, companyId)
  if (!guard.ok) return errorResponse(guard.status, guard.error)

  return Response.json({ ok: true, configured: spaceshipConfigured() })
}
