import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const addDays = (date: Date, days: number) => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!supabaseUrl || !supabaseAnonKey) {
      return new NextResponse('Missing Supabase environment variables', { status: 500 })
    }

    const auth = request.headers.get('authorization') || request.headers.get('Authorization')
    const token = auth?.startsWith('Bearer ') ? auth.slice('Bearer '.length) : null
    if (!token) return new NextResponse('Missing bearer token', { status: 401 })

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    })

    const { data: userResult, error: userErr } = await supabase.auth.getUser(token)
    if (userErr || !userResult?.user) return new NextResponse('Invalid session', { status: 401 })
    const authedUser = userResult.user

    const body = await request.json().catch(() => ({}))
    const rawPackageTier = typeof body?.packageTier === 'string' ? body.packageTier : 'basic'
    const packageTier = ['basic', 'pro', 'platinum'].includes(rawPackageTier) ? rawPackageTier : 'basic'
    const couponCode = body?.couponCode
    // The plan the visitor chose (e.g. pro_12m) is remembered across the signup
    // round-trip; fall back to the tier's monthly plan when it is missing.
    const planCode = typeof body?.planCode === 'string' && /^(basic|pro|platinum)_\d+m$/.test(body.planCode)
      ? body.planCode
      : `${packageTier}_1m`
    const intervalMonths = (() => {
      const m = planCode.match(/_(\d+)m$/)
      const n = m ? Number(m[1]) : 1
      return [1, 3, 6, 12, 24, 36].includes(n) ? n : 1
    })()

    const email = (typeof body?.email === 'string' && body.email.trim())
      ? body.email.trim().toLowerCase()
      : (authedUser.email || '').toLowerCase()
    const fullName = (typeof body?.fullName === 'string' && body.fullName.trim())
      ? body.fullName.trim()
      : (authedUser.user_metadata?.full_name || email.split('@')[0] || 'User')
    const companyEmail = (typeof body?.companyEmail === 'string' && body.companyEmail.trim())
      ? body.companyEmail.trim().toLowerCase()
      : email
    const companyName = (typeof body?.companyName === 'string' && body.companyName.trim())
      ? body.companyName.trim()
      : `${fullName}'s Company`
    const industry = (typeof body?.industry === 'string' && body.industry.trim())
      ? body.industry.trim()
      : 'General'
    const INDUSTRY_SLUGS = ['retail','services','manufacturing','education','healthcare','finance','hospitality','technology','agriculture','ngo','logistics','other']
    const rawSlug = typeof body?.industrySlug === 'string' ? body.industrySlug.trim().toLowerCase() : ''
    const industrySlug = INDUSTRY_SLUGS.includes(rawSlug) ? rawSlug : null
    const COMPANY_KINDS = ['company', 'institution', 'ngo', 'cooperative', 'individual']
    const rawKind = typeof body?.companyKind === 'string' ? body.companyKind : (typeof body?.kind === 'string' ? body.kind : 'company')
    const companyKind = COMPANY_KINDS.includes(rawKind) ? rawKind : 'company'

    if (!email) return new NextResponse('Missing user email', { status: 400 })

    const normalizedCoupon = typeof couponCode === 'string' ? couponCode.trim().toUpperCase() : null

    const { data: existingProfile } = await supabase
      .from('users')
      .select('id')
      .eq('id', authedUser.id)
      .maybeSingle()

    const { error: userProfileErr } = await supabase
      .from('users')
      .upsert(
        {
          id: authedUser.id,
          email,
          full_name: fullName,
          ...(existingProfile ? {} : { role: 'company_admin' }),
        },
        { onConflict: 'id' }
      )

    if (userProfileErr) return new NextResponse(`User profile creation failed: ${userProfileErr.message}`, { status: 400 })

    const { data: existingEmployee } = await supabase
      .from('company_employees')
      .select('company_id')
      .eq('user_id', authedUser.id)
      .limit(1)
      .maybeSingle()

    if (existingEmployee?.company_id) {
      await supabase
        .from('user_active_company')
        .upsert({ user_id: authedUser.id, company_id: existingEmployee.company_id }, { onConflict: 'user_id' })
      return NextResponse.json({ ok: true, companyId: existingEmployee.company_id, alreadyCompleted: true })
    }

    const { data: tierData, error: tierErr } = await supabase
      .from('subscription_tiers')
      .select('tier, monthly_price, yearly_price')
      .eq('tier', packageTier)
      .single()

    if (tierErr || !tierData) return new NextResponse('Invalid subscription package selected', { status: 400 })

    const { data: company, error: companyErr } = await supabase
      .from('companies')
      .insert({ name: companyName, email: companyEmail, industry, industry_slug: industrySlug, kind: companyKind, created_by: authedUser.id })
      .select()
      .single()

    if (companyErr) return new NextResponse(`Company creation failed: ${companyErr.message}`, { status: 400 })

    const { data: role, error: roleErr } = await supabase
      .from('company_roles')
      .insert({
        company_id: company.id,
        name: 'Administrator',
        description: 'Company administrator with full access',
        is_default: true,
      })
      .select()
      .single()

    if (roleErr) return new NextResponse(`Role creation failed: ${roleErr.message}`, { status: 400 })

    // Grant the administrator role every feature in the catalogue. Without this
    // the role has no explicit grants and a strict (non-admin) role matcher
    // would leave the owner with only the basic surface. Non-admin roles get
    // their grants set explicitly from the Roles screen.
    try {
      const { data: catalogue } = await supabase.from('platform_features').select('slug')
      const grants = (catalogue || [])
        .filter((f: any) => f?.slug)
        .map((f: any) => ({ company_role_id: role.id, feature_slug: f.slug, enabled: true }))
      if (grants.length) await supabase.from('company_role_features').upsert(grants, { onConflict: 'company_role_id,feature_slug' })
    } catch (e) {
      console.error('[register] role feature grant failed', e)
    }

    const { error: employeeErr } = await supabase
      .from('company_employees')
      .insert({
        user_id: authedUser.id,
        company_id: company.id,
        company_role_id: role.id,
        employee_id_number: 'EMP-001',
        department: 'Management',
        position: 'Administrator',
        status: 'active',
        joined_at: new Date().toISOString(),
      })

    if (employeeErr) return new NextResponse(`Employee creation failed: ${employeeErr.message}`, { status: 400 })

    let monthlyCost = Number(tierData.monthly_price)
    let yearlyCost = Number(tierData.yearly_price)
    let freeDays = 0
    let couponId: string | null = null
    let couponCurrentUses = 0

    if (normalizedCoupon) {
      const { data: coupon, error: couponErr } = await supabase
        .from('coupons')
        .select('id, discount_percent, discount_amount, free_days, max_uses, current_uses, expiry_date')
        .eq('code', normalizedCoupon)
        .single()

      if (couponErr || !coupon) return new NextResponse('Invalid coupon code', { status: 400 })
      if (new Date(coupon.expiry_date) < new Date()) return new NextResponse('Coupon has expired', { status: 400 })
      if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) return new NextResponse('Coupon usage limit reached', { status: 400 })

      if (coupon.discount_percent) {
        const rate = Math.min(Math.max(Number(coupon.discount_percent), 0), 100) / 100
        monthlyCost *= 1 - rate
        yearlyCost *= 1 - rate
      }

      if (coupon.discount_amount) {
        const amount = Math.max(Number(coupon.discount_amount), 0)
        monthlyCost = Math.max(0, monthlyCost - amount)
        yearlyCost = Math.max(0, yearlyCost - amount)
      }

      freeDays = coupon.free_days ? Math.max(Number(coupon.free_days), 0) : 0
      couponId = coupon.id
      couponCurrentUses = coupon.current_uses || 0
    }

    const startDate = new Date()
    const endDate = addDays(startDate, intervalMonths * 30 + freeDays)

    const { error: subscriptionErr } = await supabase.from('company_subscriptions').insert({
      company_id: company.id,
      tier: tierData.tier,
      status: 'active',
      monthly_cost: Number(monthlyCost.toFixed(2)),
      yearly_cost: Number(yearlyCost.toFixed(2)),
      billing_cycle: intervalMonths === 1 ? 'monthly' : intervalMonths === 12 ? 'yearly' : `every_${intervalMonths}_months`,
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    })

    if (subscriptionErr) return new NextResponse(`Subscription setup failed: ${subscriptionErr.message}`, { status: 400 })

    if (couponId) {
      await supabase.from('coupon_usage').insert({ coupon_id: couponId, company_id: company.id })
      await supabase.from('coupons').update({ current_uses: couponCurrentUses + 1 }).eq('id', couponId)
    }

    await supabase
      .from('user_active_company')
      .upsert({ user_id: authedUser.id, company_id: company.id }, { onConflict: 'user_id' })

    // Licensing: a new workspace gets a 7-day trial, never a free paid licence.
    // The trial endpoint gates eligibility on device fingerprint + IP, so a
    // repeat signup from a known device/network gets no trial and the workspace
    // stays unlicensed until the first payment settles on the billing page.
    let trialGranted = false
    try {
      const origin = new URL(request.url).origin
      const trialRes = await fetch(`${origin}/api/trial`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: auth || '',
        },
        body: JSON.stringify({
          action: 'start',
          companyId: company.id,
          fingerprint: typeof body?.fingerprint === 'string' ? body.fingerprint : undefined,
          msisdn: typeof body?.msisdn === 'string' ? body.msisdn : undefined,
          planCode,
        }),
      }).then((r) => r.json())
      trialGranted = Boolean(trialRes?.ok && trialRes?.granted !== false)
      if (!trialRes?.ok) console.error('[register] trial start failed', trialRes?.error)
    } catch (e) {
      console.error('[register] trial start error', e)
    }

    return NextResponse.json({ ok: true, companyId: company.id, planCode, intervalMonths, trialGranted })
  } catch (err: any) {
    return new NextResponse(err?.message || 'Server error', { status: 500 })
  }
}
