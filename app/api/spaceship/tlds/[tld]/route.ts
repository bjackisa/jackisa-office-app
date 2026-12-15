import { getTldPricing, SpaceshipError } from '@/lib/spaceship/client'
import { errorResponse, requireCompanyMember } from '@/lib/spaceship/guard'

export async function GET(request: Request, { params }: { params: Promise<{ tld: string }> }) {
  const { tld } = await params
  const companyId = new URL(request.url).searchParams.get('company_id')
  if (!companyId) return errorResponse(400, 'company_id is required')
  const guard = await requireCompanyMember(request, companyId)
  if (!guard.ok) return errorResponse(guard.status, guard.error)

  try {
    const pricing = await getTldPricing(String(tld).replace(/^\./, '').toLowerCase())
    return Response.json({ ok: true, pricing })
  } catch (error) {
    if (error instanceof SpaceshipError) return errorResponse(error.status, error.detail)
    return errorResponse(502, 'Could not reach Spaceship')
  }
}
