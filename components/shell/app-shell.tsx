'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Sidebar, SidebarContent } from '@/components/shell/sidebar'
import { Topbar } from '@/components/shell/topbar'
import { CommandPalette } from '@/components/shell/command-palette'
import { NotificationsSheet } from '@/components/shell/notifications-sheet'
import { MobileNav } from '@/components/shell/mobile-nav'
import { TrialBanner } from '@/components/trial-banner'
import { RouteLicenseGate } from '@/components/license-gate'
import { CompanyScopeProvider } from '@/components/company-scope'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { isPlatformAdmin } from '@/lib/platform-admin'

export function AppShell({
  user,
  company,
  companies,
  loading,
  logout,
  switchCompany,
  children,
}: {
  user: any
  company: any
  companies: { id: string; name: string; logo_url: string | null }[]
  loading: boolean
  logout: () => void
  switchCompany: (id: string) => void
  children: React.ReactNode
}) {
  const [commandOpen, setCommandOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationCount, setNotificationCount] = useState(0)

  const userId = user?.id ?? null

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen((value) => !value)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const loadNotificationCount = useCallback(async () => {
    if (!userId) return
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false)
    setNotificationCount(count || 0)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    loadNotificationCount()
    const channel = supabase
      .channel(`shell-count-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => loadNotificationCount()
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, loadNotificationCount])

  if (loading) {
    return <ShellSkeleton />
  }

  const sidebarProps = {
    userName: user?.full_name || 'User',
    userEmail: user?.email || '',
    userAvatar: user?.avatar_url,
    isSuperAdmin: isPlatformAdmin(user),
    userVerified: user?.kyc_status === 'verified',
    onLogout: logout,
    onOpenCommand: () => setCommandOpen(true),
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <Sidebar {...sidebarProps} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onOpenCommand={() => setCommandOpen(true)}
          onOpenNotifications={() => setNotificationsOpen(true)}
          onOpenMobile={() => setMobileOpen(true)}
          notificationCount={notificationCount}
          userName={user?.full_name || 'User'}
          userEmail={user?.email || ''}
          userAvatar={user?.avatar_url}
          companyName={company?.name || 'Workspace'}
          companies={companies}
          onSwitchCompany={switchCompany}
          companyVerified={Boolean(company?.verified)}
          userVerified={user?.kyc_status === 'verified'}
          isSuperAdmin={isPlatformAdmin(user)}
          onLogout={logout}
        />
        <TrialBanner />
        <main id="main-content" className="app-canvas flex-1 overflow-y-auto pb-20 lg:pb-0">
          <CompanyScopeProvider companyId={company?.id ?? null} userId={user?.id ?? null}>
            <RouteLicenseGate>{children}</RouteLicenseGate>
          </CompanyScopeProvider>
        </main>
      </div>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      <NotificationsSheet
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        userId={userId}
        onCountChange={setNotificationCount}
      />

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[280px] border-r-0 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Workspace navigation</SheetDescription>
          <SidebarContent {...sidebarProps} mobile onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <MobileNav
        onOpenCommand={() => setCommandOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenMenu={() => setMobileOpen(true)}
        notificationCount={notificationCount}
      />
    </div>
  )
}

function ShellSkeleton() {
  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <div className="hidden w-[264px] shrink-0 flex-col gap-4 bg-[hsl(var(--sidebar-background))] p-4 lg:flex">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-xl bg-sidebar-accent" />
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24 bg-sidebar-accent" />
            <Skeleton className="h-2 w-16 bg-sidebar-accent" />
          </div>
        </div>
        <Skeleton className="h-10 w-full rounded-xl bg-sidebar-accent" />
        <Skeleton className="h-9 w-full rounded-lg bg-sidebar-accent" />
        <div className="mt-2 space-y-2">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-full rounded-lg bg-sidebar-accent/60" />
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center justify-between border-b border-line px-5">
          <Skeleton className="h-4 w-40" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-40 rounded-lg" />
            <Skeleton className="h-8 w-20 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>
        <div className="space-y-5 p-6 lg:p-8">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-xl" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-80 rounded-xl lg:col-span-2" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  )
}
