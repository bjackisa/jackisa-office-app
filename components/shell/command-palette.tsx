'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { allNavItems, isNavGroup, NAV_SECTIONS, type NavItem } from '@/lib/nav'
import { useLicense } from '@/lib/lic/useLicense'
import {
  ArrowRight,
  CreditCard,
  FilePlus2,
  FileText,
  Headphones,
  Package,
  Plus,
  Receipt,
  Settings,
  UserPlus,
  Users,
} from 'lucide-react'

const RECENT_KEY = 'jackisa.recent-routes'

const CREATE_ACTIONS = [
  { label: 'New invoice', href: '/app/accounting/invoices?new=1', icon: FilePlus2 },
  { label: 'New expense', href: '/app/accounting/expenses?new=1', icon: Receipt },
  { label: 'Add client', href: '/app/clients?new=1', icon: Users },
  { label: 'Add product', href: '/app/catalog?new=1', icon: Package },
  { label: 'Invite team member', href: '/app/settings/team?invite=1', icon: UserPlus },
  { label: 'Run payroll', href: '/app/hr/payroll', icon: CreditCard },
]

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const { can, loading } = useLicense()
  const [recent, setRecent] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'))
    } catch {
      setRecent([])
    }
  }, [open])

  const allowed = (item: NavItem) => !item.feature || loading || can(item.feature)

  const groups = useMemo(
    () =>
      NAV_SECTIONS.map((section) => ({
        ...section,
        items: section.items
          .map((entry) => {
            if (isNavGroup(entry)) {
              const items = entry.items.filter(allowed)
              return items.length ? { ...entry, items } : null
            }
            return allowed(entry) ? entry : null
          })
          .filter(Boolean),
      })).filter((section) => section.items.length),
    [can, loading]
  )

  const recentItems = useMemo(() => {
    const byHref = new Map(allNavItems().map((item) => [item.href, item]))
    return recent.map((href) => byHref.get(href)).filter(Boolean) as NavItem[]
  }, [recent])

  const go = (href: string) => {
    try {
      const next = [href, ...recent.filter((item) => item !== href)].slice(0, 5)
      localStorage.setItem(RECENT_KEY, JSON.stringify(next))
    } catch {}
    onOpenChange(false)
    router.push(href)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl gap-0 overflow-hidden border-line p-0 shadow-3">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command className="bg-surface">
          <CommandInput placeholder="Search pages, records and actions" className="h-12 text-sm" />
          <CommandList className="max-h-[min(70vh,520px)]">
            <CommandEmpty className="py-10 text-center text-sm text-muted-foreground">No results.</CommandEmpty>

            {recentItems.length ? (
              <>
                <CommandGroup heading="Recent">
                  {recentItems.map((item) => (
                    <CommandItem key={`recent-${item.href}`} value={`recent ${item.label} ${item.href}`} onSelect={() => go(item.href)} className="gap-2.5 py-2.5">
                      <item.icon className="h-4 w-4 text-muted-foreground" />
                      <span>{item.label}</span>
                      <CommandShortcut>{item.href}</CommandShortcut>
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandSeparator />
              </>
            ) : null}

            {groups.map((section) => (
              <CommandGroup key={section.label} heading={section.label}>
                {section.items.map((entry: any) => {
                  if (isNavGroup(entry)) {
                    return entry.items.map((item: NavItem) => (
                      <CommandItem key={item.href} value={`${entry.label} ${item.label} ${item.href}`} onSelect={() => go(item.href)} className="gap-2.5 py-2.5">
                        <item.icon className="h-4 w-4 text-muted-foreground" />
                        <span>{item.label}</span>
                        <span className="ml-auto text-[11px] text-faint">{entry.label}</span>
                      </CommandItem>
                    ))
                  }
                  return (
                    <CommandItem key={entry.href} value={`${entry.label} ${entry.href}`} onSelect={() => go(entry.href)} className="gap-2.5 py-2.5">
                      <entry.icon className="h-4 w-4 text-muted-foreground" />
                      <span>{entry.label}</span>
                      <CommandShortcut>{entry.href}</CommandShortcut>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            ))}

            <CommandSeparator />
            <CommandGroup heading="Create">
              {CREATE_ACTIONS.map((action) => (
                <CommandItem key={action.href} value={`create ${action.label}`} onSelect={() => go(action.href)} className="gap-2.5 py-2.5">
                  <action.icon className="h-4 w-4 text-muted-foreground" />
                  <span>{action.label}</span>
                  <Plus className="ml-auto h-3.5 w-3.5 text-faint" />
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandSeparator />
            <CommandGroup heading="Help">
              <CommandItem value="help desk support" onSelect={() => go('/app/helpdesk')} className="gap-2.5 py-2.5">
                <Headphones className="h-4 w-4 text-muted-foreground" /> Help desk
              </CommandItem>
              <CommandItem value="billing subscription plan" onSelect={() => go('/app/settings/billing')} className="gap-2.5 py-2.5">
                <FileText className="h-4 w-4 text-muted-foreground" /> Billing
              </CommandItem>
              <CommandItem value="settings company" onSelect={() => go('/app/settings/company')} className="gap-2.5 py-2.5">
                <Settings className="h-4 w-4 text-muted-foreground" /> Settings
              </CommandItem>
            </CommandGroup>
          </CommandList>
          <div className="flex items-center justify-between border-t border-line px-3 py-2 text-[10px] text-faint">
            <span className="flex items-center gap-1.5"><ArrowRight className="h-3 w-3" /> Open</span>
            <span>Esc to close</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
