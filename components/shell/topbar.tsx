'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { findNavTrail } from '@/lib/nav'
import { initials } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/shell/theme-toggle'
import { VerificationBadge } from '@/components/verification-badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Bell,
  BookOpen,
  Building2,
  Check,
  ChevronRight,
  ChevronsUpDown,
  CreditCard,
  FilePlus2,
  FileText,
  HelpCircle,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  Receipt,
  Search,
  Settings,
  User,
  UserPlus,
  Users,
} from 'lucide-react'

const CREATE_ITEMS = [
  { label: 'New invoice', href: '/app/accounting/invoices?new=1', icon: FilePlus2 },
  { label: 'New expense', href: '/app/accounting/expenses?new=1', icon: Receipt },
  { label: 'Add client', href: '/app/clients?new=1', icon: Users },
  { label: 'Add product', href: '/app/catalog?new=1', icon: Package },
  { label: 'Invite member', href: '/app/settings/team?invite=1', icon: UserPlus },
]

export function Topbar({
  onOpenCommand,
  onOpenNotifications,
  onOpenMobile,
  notificationCount,
  userName,
  userEmail,
  userAvatar,
  companyName,
  companyVerified,
  userVerified,
  isSuperAdmin = false,
  companies = [],
  onSwitchCompany,
  onLogout,
}: {
  onOpenCommand: () => void
  onOpenNotifications: () => void
  onOpenMobile: () => void
  notificationCount: number
  userName: string
  userEmail: string
  userAvatar?: string | null
  companyName: string
  companyVerified?: boolean
  userVerified?: boolean
  isSuperAdmin?: boolean
  companies?: { id: string; name: string; logo_url: string | null }[]
  onSwitchCompany?: (id: string) => void
  onLogout?: () => void
}) {
  const pathname = usePathname()
  const trail = findNavTrail(pathname)

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line/70 bg-background/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <Button variant="ghost" size="icon" className="h-9 w-9 lg:hidden" onClick={onOpenMobile} aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            {trail.section ? <span className="hidden sm:inline">{trail.section}</span> : null}
            {trail.section ? <ChevronRight className="hidden h-3 w-3 text-faint sm:inline" /> : null}
            {trail.group ? (
              <>
                <span className="hidden md:inline">{trail.group}</span>
                <ChevronRight className="hidden h-3 w-3 text-faint md:inline" />
              </>
            ) : null}
            <span className="truncate font-medium text-foreground">{trail.item || 'Workspace'}</span>
          </div>
          <p className="truncate text-[11px] text-muted-foreground sm:hidden">{companyName}</p>
        </div>
      </div>

      <div className="flex items-center gap-0.5 sm:gap-1">
        <button
          type="button"
          onClick={onOpenCommand}
          className="hidden h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-xs text-muted-foreground shadow-soft transition-colors hover:border-line-strong hover:text-foreground md:flex"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="w-24 text-left lg:w-32">Search</span>
          <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[9px] text-faint">⌘K</kbd>
        </button>

        <Button variant="ghost" size="icon" className="h-9 w-9 md:hidden" onClick={onOpenCommand} aria-label="Search">
          <Search className="h-4 w-4" />
        </Button>

        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="ml-1 h-9 gap-1.5 rounded-full px-3 sm:px-4">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">New</span>
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>Create</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">Create</DropdownMenuLabel>
            {CREATE_ITEMS.map((item) => (
              <DropdownMenuItem key={item.href} asChild>
                <Link href={item.href} className="gap-2">
                  <item.icon className="h-4 w-4" /> {item.label}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Desktop-only quick actions (kept clean on the topbar) */}
        <div className="hidden sm:flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-9 w-9 text-muted-foreground" onClick={onOpenNotifications} aria-label="Notifications">
                <Bell className="h-4 w-4" />
                {notificationCount > 0 ? (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground ring-2 ring-surface">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                ) : null}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Notifications</TooltipContent>
          </Tooltip>

          <ThemeToggle />

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" aria-label="Help">
                    <HelpCircle className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Help</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem asChild>
                <Link href="/app/helpdesk" className="gap-2"><MessageSquare className="h-4 w-4" /> Help desk</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/app/settings/license" className="gap-2"><BookOpen className="h-4 w-4" /> Licence &amp; plan</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/app/settings/billing" className="gap-2"><CreditCard className="h-4 w-4" /> Billing</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onOpenCommand} className="gap-2">
                <Search className="h-4 w-4" /> Search <span className="ml-auto font-mono text-[10px] text-faint">⌘K</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="mx-1 h-5 w-px bg-line" />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex items-center gap-2 rounded-lg p-1 pr-1.5 transition-colors hover:bg-surface-2">
              {userAvatar ? (
                <img src={userAvatar} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-line" />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary ring-2 ring-primary/10">
                  {initials(userName)}
                </div>
              )}
              <div className="hidden min-w-0 text-left sm:block">
                <p className="flex items-center gap-1 truncate text-xs font-semibold leading-tight">
                  {userName}
                  <VerificationBadge
                    kind={isSuperAdmin ? 'super_admin' : 'individual'}
                    verified={isSuperAdmin || userVerified}
                  />
                </p>
                <p className="flex items-center gap-1 truncate text-[10px] leading-tight text-muted-foreground">
                  {companyName}
                  <VerificationBadge kind="company" verified={companyVerified} />
                  <ChevronsUpDown className="h-2.5 w-2.5 shrink-0 opacity-50" />
                </p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="font-normal">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-semibold">{userName}</p>
                <VerificationBadge
                  kind={isSuperAdmin ? 'super_admin' : 'individual'}
                  verified={isSuperAdmin || userVerified}
                  showLabel
                />
              </div>
              <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
              {companyVerified ? (
                <div className="mt-1.5">
                  <VerificationBadge kind="company" verified showLabel />
                </div>
              ) : null}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="px-2 pb-1 pt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Workspaces</DropdownMenuLabel>
            {companies.length ? companies.map((workspace) => (
              <DropdownMenuItem key={workspace.id} onClick={() => onSwitchCompany?.(workspace.id)} className="gap-2">
                <Building2 className="h-4 w-4" />
                <span className="truncate">{workspace.name}</span>
                {workspace.name === companyName ? <Check className="ml-auto h-3.5 w-3.5 text-primary" /> : null}
              </DropdownMenuItem>
            )) : <DropdownMenuItem disabled>No other workspaces</DropdownMenuItem>}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/app/settings/company" className="gap-2"><User className="h-4 w-4" /> Profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/app/settings/company" className="gap-2"><Settings className="h-4 w-4" /> Workspace settings</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/app/settings/billing" className="gap-2"><CreditCard className="h-4 w-4" /> Billing</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/app/settings/license" className="gap-2"><FileText className="h-4 w-4" /> Licence</Link>
            </DropdownMenuItem>
            {/* Mobile-only quick actions under the user menu */}
            <DropdownMenuSeparator className="sm:hidden" />
            <DropdownMenuLabel className="px-2 pb-1 pt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground sm:hidden">Quick actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={onOpenNotifications} className="gap-2 sm:hidden">
              <Bell className="h-4 w-4" /> Notifications
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onOpenCommand} className="gap-2 sm:hidden">
              <Search className="h-4 w-4" /> Search
            </DropdownMenuItem>
            <DropdownMenuSeparator className="sm:hidden" />
            <DropdownMenuItem onClick={onLogout} className="text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
