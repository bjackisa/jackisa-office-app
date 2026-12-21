export const PLATFORM_OWNER_EMAIL = 'barackdanieljackisa@gmail.com'

export function isPlatformOwnerEmail(email?: string | null): boolean {
  return String(email || '').trim().toLowerCase() === PLATFORM_OWNER_EMAIL
}

/**
 * The platform owner is a permanent super-admin. The role check remains for
 * other platform operators; the email check is the non-negotiable override.
 */
export function isPlatformAdmin(user?: {
  email?: string | null
  role?: string | null
  is_active?: boolean | null
} | null): boolean {
  if (!user) return false
  if (isPlatformOwnerEmail(user.email)) return true
  return String(user.role || '').toLowerCase() === 'super_admin' && user.is_active !== false
}
