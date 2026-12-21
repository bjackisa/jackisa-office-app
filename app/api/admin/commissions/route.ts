import { NextRequest, NextResponse } from 'next/server'
import { lic } from '@/lib/lic/client'
import { requireSuperAdmin } from '@/lib/lic/serverAuth'
import { adminClient, adminAvailable } from '@/lib/lic/peer'

export const dynamic = 'force-dynamic'

type MerchantRow = {
  peer: string
  settlement_code: string
  display_name: string
  commission_bps: number
  commission_vat_bps: number
  commission_vat_inclusive: boolean
  payout_rail: 'mm' | 'gwallet' | 'none'
  payout_msisdn: string | null
  payout_wallet_email: string | null
  payout_name: string | null
  is_internal: boolean
  is_active: boolean
}

function cleanPeer(value: unknown): string {
  return String(value || '').trim().toLowerCase()
}

function generatedSettlementCode(peer: string): string {
  const cleaned = peer.replace(/[^a-z0-9]/g, '').toUpperCase()
  const base = cleaned.length >= 3 ? cleaned : `M${cleaned}`.padEnd(3, 'X')
  return base.length <= 16 ? base : `${base.slice(0, 8)}${base.slice(-8)}`
}

function parseBps(value: unknown, fallback = 250): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(0, Math.min(10000, Math.round(n)))
}

/**
 * POST /api/admin/commissions
 * Body: { action: 'list' | 'upsert', ... }
 *
 * Per-website commission settings. Super-admin only. The licence hub is the
 * execution authority, so every save is written there first and then mirrored
 * into Supabase for the office console and each company's own settlement view.
 */
export async function POST(req: NextRequest) {
  const gate = await requireSuperAdmin(req)
  if ('error' in gate) return NextResponse.json({ ok: false, error: gate.error }, { status: gate.status })
  if (!adminAvailable()) return NextResponse.json({ ok: false, error: 'Not configured' }, { status: 500 })

  const body = await req.json().catch(() => ({}))
  const action = String(body?.action || 'list')
  const db = adminClient()

  if (action === 'list') {
    const [settingsRes, companiesRes, hubRes] = await Promise.all([
      db.from('platform_merchant_settings').select('*').order('created_at', { ascending: true }),
      db.from('companies').select('id, name, email, kind').order('name', { ascending: true }),
      lic.adminMerchants('list'),
    ])
    if (settingsRes.error) {
      return NextResponse.json({ ok: false, error: settingsRes.error.message }, { status: 400 })
    }
    if (companiesRes.error) {
      return NextResponse.json({ ok: false, error: companiesRes.error.message }, { status: 400 })
    }
    const hubOk = hubRes.api_status === '200'
    return NextResponse.json({
      ok: true,
      settings: settingsRes.data || [],
      companies: companiesRes.data || [],
      hub: hubOk ? hubRes.data?.merchants || [] : [],
      warning: hubOk ? null : (hubRes.errors?.error_text || 'The licence hub is not reachable. Showing the local mirror.'),
    })
  }

  if (action !== 'upsert') {
    return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 })
  }

  let companyId = String(body?.company_id || '').trim() || null
  let displayName = String(body?.display_name || '').trim()

  let peer = cleanPeer(body?.peer)
  if (!peer) {
    if (!displayName) {
      return NextResponse.json({ ok: false, error: 'Display name is required' }, { status: 400 })
    }
    const base = displayName
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'site'
    peer = base
    for (let n = 2; n < 100; n += 1) {
      const { data: clash } = await db
        .from('platform_merchant_settings')
        .select('peer')
        .eq('peer', peer)
        .maybeSingle()
      if (!clash) break
      peer = `${base.slice(0, 36)}_${n}`
    }
  }
  if (!/^[a-z0-9_]{2,40}$/.test(peer)) {
    return NextResponse.json({ ok: false, error: 'Could not generate a valid peer key' }, { status: 400 })
  }

  const { data: existing } = await db
    .from('platform_merchant_settings')
    .select('company_id, settlement_code, site_code')
    .eq('peer', peer)
    .maybeSingle()

  if (!companyId) companyId = existing?.company_id || null
  if (!companyId) {
    const { data: jackisa } = await db
      .from('companies')
      .select('id')
      .ilike('name', '%jackisa technologies%')
      .limit(1)
      .maybeSingle()
    companyId = jackisa?.id || null
  }
  if (companyId) {
    const { data: company, error: companyError } = await db
      .from('companies')
      .select('id, name')
      .eq('id', companyId)
      .maybeSingle()
    if (companyError) return NextResponse.json({ ok: false, error: companyError.message }, { status: 400 })
    if (!company) return NextResponse.json({ ok: false, error: 'Company not found' }, { status: 404 })
    if (!displayName) displayName = company.name
  }

  let settlementCode = String(existing?.settlement_code || '').trim().toUpperCase()
  if (!settlementCode) {
    const base = generatedSettlementCode(peer)
    settlementCode = base
    for (let n = 2; n < 10; n += 1) {
      const { data: clash } = await db
        .from('platform_merchant_settings')
        .select('peer')
        .eq('settlement_code', settlementCode)
        .neq('peer', peer)
        .maybeSingle()
      if (!clash) break
      settlementCode = `${base.slice(0, 14)}${n}`.slice(0, 16)
    }
  }
  if (!/^[A-Z0-9]{2,16}$/.test(settlementCode)) {
    return NextResponse.json({ ok: false, error: 'Could not generate a settlement code' }, { status: 500 })
  }

  const payoutRail = String(body?.payout_rail || 'mm').toLowerCase()
  if (payoutRail !== 'mm' && payoutRail !== 'gwallet' && payoutRail !== 'none') {
    return NextResponse.json({ ok: false, error: 'payout_rail must be mm, gwallet or none' }, { status: 400 })
  }

  const commissionBps = parseBps(body?.commission_bps)
  const commissionVatBps = parseBps(body?.commission_vat_bps, 1800)
  const commissionVatInclusive = body?.commission_vat_inclusive === undefined
    ? true
    : Boolean(body?.commission_vat_inclusive)
  const payoutMsisdn = String(body?.payout_msisdn || '').replace(/\D/g, '')
  if (payoutMsisdn && (payoutMsisdn.length < 12 || payoutMsisdn.length > 15)) {
    return NextResponse.json({ ok: false, error: 'payout_msisdn must be a full international mobile number' }, { status: 400 })
  }
  const payoutWalletEmail = String(body?.payout_wallet_email || '').trim().toLowerCase()
  if (payoutWalletEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payoutWalletEmail)) {
    return NextResponse.json({ ok: false, error: 'payout_wallet_email must be a valid email' }, { status: 400 })
  }
  const payoutName = String(body?.payout_name || '').trim()
  const siteCode = String(existing?.site_code || peer).trim()
  if (!/^[a-z0-9_\-]{2,64}$/.test(siteCode)) {
    return NextResponse.json({ ok: false, error: 'site_code must be 2-64 lowercase letters, digits, hyphens or underscores' }, { status: 400 })
  }

  const merchant: MerchantRow = {
    peer,
    settlement_code: settlementCode,
    display_name: displayName || peer,
    commission_bps: commissionBps,
    commission_vat_bps: commissionVatBps,
    commission_vat_inclusive: commissionVatInclusive,
    payout_rail: payoutRail as 'mm' | 'gwallet' | 'none',
    payout_msisdn: payoutMsisdn || null,
    payout_wallet_email: payoutWalletEmail || null,
    payout_name: payoutName || null,
    is_internal: Boolean(body?.is_internal),
    is_active: body?.is_active === undefined ? true : Boolean(body?.is_active),
  }

  const hub = await lic.adminMerchants('upsert', merchant)
  if (hub.api_status !== '200') {
    return NextResponse.json(
      { ok: false, error: hub.errors?.error_text || 'The licence hub rejected the setting' },
      { status: Number(hub.api_status) >= 400 ? Number(hub.api_status) : 502 }
    )
  }

  const { error } = await db.from('platform_merchant_settings').upsert(
    {
      company_id: companyId,
      peer,
      display_name: merchant.display_name,
      site_code: siteCode,
      settlement_code: settlementCode,
      commission_bps: commissionBps,
      payout_rail: payoutRail,
      payout_msisdn: merchant.payout_msisdn,
      payout_wallet_email: merchant.payout_wallet_email,
      payout_name: merchant.payout_name,
      is_internal: merchant.is_internal,
      is_active: merchant.is_active,
      updated_by: gate.caller.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'peer' }
  )
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

  return NextResponse.json({ ok: true, merchant: hub.data?.merchant || merchant })
}
