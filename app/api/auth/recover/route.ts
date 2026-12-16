import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { recoveryEmail } from '@/lib/auth/recovery-email'
import { sendEmail } from '@/lib/lic/notify'
import { hit, hitIp } from '@/lib/security/rate-limit'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DEFAULT_ORIGIN = 'https://office.jackisa.com'

export async function POST(req: NextRequest) {
  const ipLimit = hitIp(req, 'auth-recover', { windowSeconds: 900, max: 5 })
  if (!ipLimit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    )
  }

  const body = (await req.json().catch(() => ({}))) as { email?: string }
  const email = String(body.email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(email)) return NextResponse.json({ ok: true })

  const emailLimit = hit(`auth-recover:${email}`, { windowSeconds: 3600, max: 3 })
  if (!emailLimit.ok) return NextResponse.json({ ok: true })

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    console.error('[auth/recover] Supabase service credentials are missing')
    return NextResponse.json({ ok: false, error: 'Password recovery is not configured.' }, { status: 500 })
  }

  const requestOrigin = req.headers.get('origin') || ''
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(requestOrigin)
  const origin = isLocal
    ? requestOrigin
    : (process.env.NEXT_PUBLIC_APP_URL || DEFAULT_ORIGIN).replace(/\/$/, '')
  const redirectTo = `${origin}/auth/reset-password`

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data, error } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: { redirectTo },
  })

  if (error) {
    // Unknown addresses deliberately look the same as delivered ones.
    if (!/not found/i.test(error.message)) {
      console.error('[auth/recover] could not generate a recovery link:', error.message)
      return NextResponse.json({ ok: false, error: 'We could not prepare a reset link. Please try again.' }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  }

  const actionLink = data?.properties?.action_link
  if (!actionLink) {
    console.error('[auth/recover] recovery link response did not include an action link')
    return NextResponse.json({ ok: false, error: 'We could not prepare a reset link. Please try again.' }, { status: 500 })
  }

  const sent = await sendEmail({
    to: email,
    subject: 'Reset your Jackisa Office password',
    html: recoveryEmail({ actionLink, email }),
    template: 'password_recovery',
  })

  if (!sent.ok) {
    console.error('[auth/recover] reset email was not delivered:', sent.error || 'unknown error')
    return NextResponse.json({ ok: false, error: 'We could not send the reset email. Please try again in a moment.' }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
