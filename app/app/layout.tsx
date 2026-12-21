'use client'

import { useAuth } from '@/lib/hooks/useAuth'
import { LicenseProvider } from '@/lib/lic/useLicense'
import { AppShell } from '@/components/shell/app-shell'
import { isPlatformAdmin } from '@/lib/platform-admin'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, company, companies, employee, role, loading, logout, switchCompany } = useAuth()

  return (
    <LicenseProvider
      companyId={company?.id ?? null}
      companyKind={(company as any)?.kind ?? null}
      industry={(company as any)?.industry ?? null}
      companyVerified={Boolean((company as any)?.verified)}
      userKycStatus={(user as any)?.kyc_status ?? null}
      employee={employee}
      role={role}
      userId={user?.id ?? null}
      isSuperAdmin={isPlatformAdmin(user)}
    >
      <AppShell
        user={user}
        company={company}
        companies={companies}
        loading={loading}
        logout={logout}
        switchCompany={switchCompany}
      >
        {children}
      </AppShell>
    </LicenseProvider>
  )
}
