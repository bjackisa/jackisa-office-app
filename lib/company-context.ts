import { supabase } from '@/lib/supabase'

const ACTIVE_EMPLOYEE_STATUSES = ['active', 'pending_invitation']

export interface SessionContext {
  userId: string
  email: string | null
  displayName: string
  companyId: string | null
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return null

  const userId = session.user.id
  const fallbackName = session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User'

  const [{ data: userData }, { data: preferredCompany }, { data: memberships }] = await Promise.all([
    supabase
      .from('users')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('user_active_company')
      .select('company_id')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('company_employees')
      .select('company_id, created_at')
      .eq('user_id', userId)
      .in('status', ACTIVE_EMPLOYEE_STATUSES)
      .order('created_at', { ascending: true }),
  ])

  const companyIds = new Set((memberships || []).map((row) => row.company_id))
  const preferredId = preferredCompany?.company_id
  const companyId = preferredId && companyIds.has(preferredId)
    ? preferredId
    : memberships?.[0]?.company_id ?? null

  return {
    userId,
    email: session.user.email ?? null,
    displayName: userData?.full_name || fallbackName,
    companyId,
  }
}
