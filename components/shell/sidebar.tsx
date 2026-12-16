'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { initials } from '@/lib/format'
import { useLicense } from '@/lib/lic/useLicense'
import { isNavGroup, NAV_SECTIONS, type NavGroup, type NavItem } from '@/lib/nav'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Building2,
  ChevronDown,
  ChevronsUpDown,
  CreditCard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'

const LOGO = '/jackisa-mark.svg'

export interface SidebarProps {
  companyName: string
  companyLogo?: string | null
  companies?: { id: string; name: string; logo_url: string | null }[]
  onSwitchCompany?: (id: string) => void
  userName: string
  userEmail: string
  userAvatar?: string | null
  isSuperAdmin?: boolean
  onLogout?: () => void
  onOpenCommand: () => void
  onNavigate?: () => void
  mobile?: boolean
}

export function SidebarContent({
  companyName,
  companyLogo,
  companies = [],
  onSwitchCompany,
  userName,
  userEmail,
  userAvatar,
  isSuperAdmin = false,
  onLogout,
  onOpenCommand,
  onNavigate,
  mobile = false,
}: SidebarProps) {
  const pathname = usePathname()
  const { can, loading, tier, trial, badge } = useLicense()
  const [collapsed, setCollapsed] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (mobile) return
    try {
      setCollapsed(localStorage.getItem('jackisa.sidebar-collapsed') === '1')
    } catch {}
  }, [mobile])

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value
      try {
        localStorage.setItem('jackisa.sidebar-collapsed', next ? '1' : '0')
      } catch {}
      return next
    })
  }

  const sections = useMemo(() => {
    return NAV_SECTIONS.map((section) => {
      const items = section.items
        .map((entry) => {
          if (isNavGroup(entry)) {
            const items = entry.items.filter((item) => !item.superAdminOnly || isSuperAdmin)
            return items.length ? { ...entry, items } : null
          }
          if (entry.superAdminOnly && !isSuperAdmin) return null
          return entry
        })
        .filter((entry): entry is NavItem | NavGroup => Boolean(entry))
      return { ...section, items }
    }).filter((section) => section.items.length)
  }, [isSuperAdmin])

  useEffect(() => {
    for (const section of sections) {
      for (const entry of section.items) {
        if (!isNavGroup(entry)) continue
        const active = entry.items.some((item) => pathname === item.href || pathname.startsWith(item.href + '/'))
        if (active) setOpenGroups((current) => (current[entry.label] ? current : { ...current, [entry.label]: true }))
      }
    }
  }, [pathname, sections])

  const isAllowed = (item: NavItem) => !item.feature || loading || can(item.feature)

  const itemClass = (active: boolean, nested = false) =>
    cn(
      'group relative flex items-center gap-2.5 rounded-lg text-[13px] transition-colors duration-150',
      nested ? 'px-2.5 py-[7px]' : 'px-2.5 py-2',
      active ? 'bg-sidebar-accent font-medium text-sidebar-foreground' : 'text-sidebar-foreground/55 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground/85',
      collapsed && !mobile && !nested && 'justify-center px-0'
    )

  const renderItem = (item: NavItem, nested = false) => {
    const active = pathname === item.href || (item.href !== '/app' && pathname.startsWith(item.href + '/'))
    if (!isAllowed(item)) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger asChild>
            <div className={cn(itemClass(false, nested), 'cursor-not-allowed text-sidebar-foreground/35')} aria-disabled>
              <item.icon className={cn(nested ? 'h-4 w-4' : 'h-[18px] w-[18px]', 'shrink-0')} />
              {!collapsed || mobile ? <span className="truncate">{item.label}</span> : null}
              {!collapsed || mobile ? <ShieldCheck className="ml-auto h-3 w-3 shrink-0 opacity-40" /> : null}
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">Available on a higher plan</TooltipContent>
        </Tooltip>
      )
    }
    return (
      <Tooltip key={item.href}>
        <TooltipTrigger asChild>
          <Link href={item.href} onClick={onNavigate} className={itemClass(active, nested)} aria-current={active ? 'page' : undefined}>
            {active ? <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-r bg-primary" /> : null}
            <item.icon className={cn(nested ? 'h-4 w-4' : 'h-[18px] w-[18px]', 'shrink-0', active ? 'text-primary' : 'opacity-80')} />
            {!collapsed || mobile ? <span className="truncate">{item.label}</span> : null}
          </Link>
        </TooltipTrigger>
        {collapsed && !mobile ? <TooltipContent side="right">{item.label}</TooltipContent> : null}
      </Tooltip>
    )
  }

  const renderGroup = (group: NavGroup) => {
    const active = group.items.some((item) => pathname === item.href || pathname.startsWith(item.href + '/'))
    const open = openGroups[group.label] ?? active

    if (collapsed && !mobile) {
      return (
        <Tooltip key={group.label}>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => {
                setCollapsed(false)
                setOpenGroups((current) => ({ ...current, [group.label]: true }))
              }}
              className={cn(itemClass(active), 'w-full justify-center px-0')}
            >
              <group.icon className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-primary' : 'opacity-80')} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">{group.label}</TooltipContent>
        </Tooltip>
      )
    }

    return (
      <div key={group.label}>
        <button
          type="button"
          onClick={() => setOpenGroups((current) => ({ ...current, [group.label]: !open }))}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors duration-150',
            active ? 'text-sidebar-foreground' : 'text-sidebar-foreground/55 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground/85'
          )}
          aria-expanded={open}
        >
          <group.icon className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-primary' : 'opacity-80')} />
          <span className="flex-1 truncate text-left">{group.label}</span>
          <ChevronDown className={cn('h-3.5 w-3.5 text-sidebar-foreground/45 transition-transform duration-200', open && 'rotate-180')} />
        </button>
        {open ? (
          <div className="relative ml-[19px] mt-0.5 space-y-0.5 border-l border-sidebar-border pl-2.5">
            {group.items.map((item) => renderItem(item, true))}
          </div>
        ) : null}
      </div>
    )
  }

  const currentCompany = companies.find((company) => company.name === companyName)

  return (
    <aside
      className={cn(
        'flex h-full flex-col rounded-2xl border border-sidebar-border bg-[hsl(var(--sidebar-background))] text-sidebar-foreground shadow-soft transition-[width] duration-200',
        collapsed && !mobile ? 'w-[72px]' : 'w-[264px]'
      )}
      aria-label="Main navigation"
    >
      <div className={cn('flex items-center gap-2.5 px-4 pb-3 pt-4', collapsed && !mobile && 'flex-col gap-2 px-0')}>
        <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sidebar-accent/70 p-1.5 ring-1 ring-sidebar-border', collapsed && !mobile && 'h-8 w-8')}>
          <img src={companyLogo || LOGO} alt="" className="h-full w-full object-contain" />
        </div>
        {!collapsed || mobile ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold tracking-tight text-sidebar-foreground">Jackisa Office</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/45">Enterprise</p>
          </div>
        ) : null}
        {!mobile ? (
          <button
            type="button"
            onClick={toggleCollapsed}
            className="rounded-lg p-1.5 text-sidebar-foreground/45 transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-foreground/70"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        ) : null}
      </div>

      {!collapsed || mobile ? (
        <div className="px-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="flex w-full items-center gap-2.5 rounded-xl border border-sidebar-border bg-sidebar-accent/60 px-2.5 py-2 text-left transition-colors hover:bg-sidebar-accent/80">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary/10 text-sidebar-primary">
                  {currentCompany?.logo_url ? <img src={currentCompany.logo_url} alt="" className="h-5 w-5 rounded object-contain" /> : <Building2 className="h-3.5 w-3.5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-sidebar-foreground/90">{companyName}</p>
                  <p className="text-[10px] text-sidebar-foreground/45">Workspace</p>
                </div>
                <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/40" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">Workspaces</DropdownMenuLabel>
              {companies.length ? companies.map((company) => (
                <DropdownMenuItem key={company.id} onClick={() => onSwitchCompany?.(company.id)} className="gap-2">
                  <Building2 className="h-4 w-4" />
                  <span className="truncate">{company.name}</span>
                  {company.name === companyName ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" /> : null}
                </DropdownMenuItem>
              )) : <DropdownMenuItem disabled>No other workspaces</DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/app/settings/company" onClick={onNavigate}><Settings className="h-4 w-4" /> Workspace settings</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}

      <div className="px-3 py-2.5">
        <button
          type="button"
          onClick={onOpenCommand}
          className={cn(
            'flex w-full items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/50 px-2.5 py-2 text-left text-sidebar-foreground/45 transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-foreground/70',
            collapsed && !mobile && 'justify-center px-0'
          )}
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          {!collapsed || mobile ? (
            <>
              <span className="flex-1 text-xs">Search</span>
              <kbd className="rounded border border-sidebar-border bg-sidebar-accent/60 px-1.5 py-0.5 font-mono text-[9px] text-sidebar-foreground/45">⌘K</kbd>
            </>
          ) : null}
        </button>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-3 scrollbar-none">
        {sections.map((section) => (
          <div key={section.label}>
            {!collapsed || mobile ? (
              <p className="mb-1.5 px-2.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/35">{section.label}</p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-accent/70" />
            )}
            <div className="space-y-0.5">
              {section.items.map((entry) => (isNavGroup(entry) ? renderGroup(entry) : renderItem(entry)))}
            </div>
          </div>
        ))}
      </nav>

      {!collapsed || mobile ? (
        <div className="px-3 pb-2">
          <Link href="/app/settings/license" onClick={onNavigate} className="flex items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/50 px-2.5 py-2 transition-colors hover:bg-sidebar-accent/70">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-success" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-medium text-sidebar-foreground/70">{tier ? tier.charAt(0).toUpperCase() + tier.slice(1) : 'Basic'} plan</p>
              <p className="truncate text-[10px] text-sidebar-foreground/45">{trial?.active ? `Trial · ${trial.daysLeft}d left` : 'Manage licence'}</p>
            </div>
            {badge ? <span className="rounded bg-warning-soft px-1.5 py-0.5 text-[9px] font-bold text-warning">KYC</span> : null}
          </Link>
        </div>
      ) : null}

      <div className={cn('border-t border-sidebar-border p-3', collapsed && !mobile && 'px-2')}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className={cn('flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent/60', collapsed && !mobile && 'justify-center px-0')}>
              {userAvatar ? (
                <img src={userAvatar} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-sidebar-border" />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sidebar-primary/10 text-[11px] font-semibold text-sidebar-primary ring-2 ring-sidebar-border">{initials(userName)}</div>
              )}
              {!collapsed || mobile ? (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-sidebar-foreground/85">{userName}</p>
                  <p className="truncate text-[10px] text-sidebar-foreground/45">{userEmail}</p>
                </div>
              ) : null}
              {!collapsed || mobile ? <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/40" /> : null}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-56">
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">Account</DropdownMenuLabel>
            <DropdownMenuItem asChild><Link href="/app/settings/company" onClick={onNavigate}><User className="h-4 w-4" /> Profile</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/app/settings/billing" onClick={onNavigate}><CreditCard className="h-4 w-4" /> Billing</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/app/settings/license" onClick={onNavigate}><Sparkles className="h-4 w-4" /> Licence</Link></DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onLogout} className="text-destructive focus:text-destructive"><LogOut className="h-4 w-4" /> Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  )
}

export function Sidebar(props: SidebarProps) {
  return (
    <div className="hidden h-dvh shrink-0 p-3 lg:block">
      <SidebarContent {...props} />
    </div>
  )
}
