'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Home, Bell, Plus, LayoutGrid, Search } from 'lucide-react'

export function MobileNav({
  onOpenCommand,
  onOpenNotifications,
  onOpenMenu,
  notificationCount,
}: {
  onOpenCommand: () => void
  onOpenNotifications: () => void
  onOpenMenu: () => void
  notificationCount: number
}) {
  const pathname = usePathname()
  const item = (href: string) => pathname === href || (href !== '/app' && pathname.startsWith(href + '/'))

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Quick navigation">
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
        <Link href="/app" className={cn('flex flex-col items-center gap-1 rounded-lg py-1.5 text-[10px]', item('/app') ? 'text-primary' : 'text-muted-foreground')}>
          <Home className="h-5 w-5" />
          Home
        </Link>
        <button type="button" onClick={onOpenCommand} className="flex flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] text-muted-foreground">
          <Search className="h-5 w-5" />
          Search
        </button>
        <button type="button" onClick={onOpenCommand} className="-mt-7 flex h-14 w-14 items-center justify-center justify-self-center rounded-2xl bg-primary text-primary-foreground shadow-2 ring-4 ring-background" aria-label="Create">
          <Plus className="h-6 w-6" />
        </button>
        <button type="button" onClick={onOpenNotifications} className="relative flex flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] text-muted-foreground">
          <Bell className="h-5 w-5" />
          Alerts
          {notificationCount > 0 ? <span className="absolute right-2 top-0 h-2 w-2 rounded-full bg-primary" /> : null}
        </button>
        <button type="button" onClick={onOpenMenu} className="flex flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] text-muted-foreground">
          <LayoutGrid className="h-5 w-5" />
          More
        </button>
      </div>
    </nav>
  )
}
