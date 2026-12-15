import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'public-anon-key-placeholder'

export type GuardResult =
  | { ok: true; user: User; supabase: SupabaseClient }
  | { ok: false; status: number; error: string }

export async function requireCompanyMember(request: Request, companyId: string | null): Promise<GuardResult> {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim()
  if (!token) return { ok: false, status: 401, error: 'Missing session' }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return { ok: false, status: 401, error: 'Invalid session' }

  if (companyId) {
    const { data: member } = await supabase.rpc('jo_is_company_member', { p_company_id: companyId })
    if (!member) return { ok: false, status: 403, error: 'Not a member of this company' }
  }

  return { ok: true, user: data.user, supabase }
}

export function errorResponse(status: number, error: string) {
  return Response.json({ ok: false, error }, { status })
}

export function isValidDomain(domain: string): boolean {
  return /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/i.test(domain)
}
