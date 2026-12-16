'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLicense } from '@/lib/lic/useLicense'
import { featureDef, TIER_LABELS } from '@/lib/lic/features'
import { featureForRoute } from '@/lib/nav'
import { Button } from '@/components/ui/button'
import { Lock, ArrowUpRight, ShieldAlert } from 'lucide-react'

/** Routes that must always stay reachable so a user can fix their licence. */
const UNGATED = ['/app/settings', '/app/helpdesk']
const UNGATED_EXACT = ['/app', '/app/']

/**
 * Route-aware gate. Reads the current path, maps it to a feature slug and
 * blocks the page when the tier, business type or role does not unlock it.
 * Settings stay open so the billing page is always reachable.
 */
export function RouteLicenseGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (UNGATED_EXACT.includes(pathname)) return <>{children}</>
  if (UNGATED.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return <>{children}</>
  }
  const feature = featureForRoute(pathname)
  if (!feature) return <>{children}</>
  return <LicenseGate feature={feature}>{children}</LicenseGate>
}

/**
 * Route-level gate. Wrap any page's content:
 *   <LicenseGate feature="education"> ... </LicenseGate>
 * Explains the actual reason a feature is unavailable: plan tier, workspace
 * type, role, an explicit override, or a lapsed licence.
 */
export function LicenseGate({ feature, children }: { feature?: string; children: React.ReactNode }) {
  const { loading, valid, status, access, tier, trial, isSuperAdmin } = useLicense()

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      </div>
    )
  }

  if (!isSuperAdmin && !valid && status !== 'unknown') {
    return (
      <div className="max-w-lg mx-auto mt-16 p-8 rounded-2xl border border-destructive/20 bg-card text-center">
        <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-5">
          <ShieldAlert className="w-7 h-7 text-destructive" />
        </div>
        <h2 className="text-lg font-bold text-foreground mb-2">Your licence has lapsed</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Renew your Jackisa Office licence to restore access to your workspace.
        </p>
        <Button asChild className="shadow-glow-primary">
          <Link href="/app/settings/billing">Renew now</Link>
        </Button>
      </div>
    )
  }

  if (feature) {
    const decision = access(feature)
    if (!decision.allowed) {
      const def = featureDef(feature)
      const name = def?.name || 'This feature'

      if (decision.reason === 'kind') {
        return (
          <div className="max-w-lg mx-auto mt-16 p-8 rounded-2xl border border-border/50 bg-card text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
              <Lock className="w-7 h-7 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground mb-2">{name} is not available for this workspace</h2>
            <p className="text-sm text-muted-foreground mb-6">
              This module is built for a different kind of organisation. Your current workspace type does not include it.
            </p>
            <Button asChild variant="outline">
              <Link href="/app">Back to dashboard</Link>
            </Button>
          </div>
        )
      }

      if (decision.reason === 'role') {
        return (
          <div className="max-w-lg mx-auto mt-16 p-8 rounded-2xl border border-border/50 bg-card text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
              <Lock className="w-7 h-7 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground mb-2">{name} is not enabled for your role</h2>
            <p className="text-sm text-muted-foreground mb-6">
              A workspace administrator can grant this module to your role in Roles & permissions.
            </p>
            <Button asChild variant="outline">
              <Link href="/app">Back to dashboard</Link>
            </Button>
          </div>
        )
      }

      if (decision.reason === 'override') {
        return (
          <div className="max-w-lg mx-auto mt-16 p-8 rounded-2xl border border-border/50 bg-card text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
              <Lock className="w-7 h-7 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground mb-2">{name} is turned off</h2>
            <p className="text-sm text-muted-foreground mb-6">
              This module has been disabled for this workspace. A workspace administrator can re-enable it.
            </p>
            <Button asChild variant="outline">
              <Link href="/app">Back to dashboard</Link>
            </Button>
          </div>
        )
      }

      const need = decision.requiredTier
      return (
        <div className="max-w-lg mx-auto mt-16 p-8 rounded-2xl border border-border/50 bg-card text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
            <Lock className="w-7 h-7 text-primary" />
          </div>
          <h2 className="text-lg font-bold text-foreground mb-2">{name} is available on {need ? TIER_LABELS[need] : 'a higher plan'}</h2>
          <p className="text-sm text-muted-foreground mb-6">
            You are on <span className="font-semibold">{TIER_LABELS[tier]}</span>
            {trial?.active ? ' (trial)' : ''}. Upgrade to unlock it.
          </p>
          <Button asChild className="shadow-glow-primary">
            <Link href="/app/settings/billing">
              Upgrade plan <ArrowUpRight className="w-4 h-4 ml-1.5" />
            </Link>
          </Button>
        </div>
      )
    }
  }

  return <>{children}</>
}
