'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { formatRelativeTime } from '@/lib/format'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Bell,
  CheckCheck,
  CreditCard,
  FileText,
  Info,
  ShieldCheck,
  TriangleAlert,
  UserPlus,
} from 'lucide-react'
import type { Notification } from '@/types'

const TYPE_ICON: Record<string, any> = {
  payment: CreditCard,
  invoice: FileText,
  security: ShieldCheck,
  warning: TriangleAlert,
  invite: UserPlus,
  success: CheckCheck,
  info: Info,
}

function groupLabel(date: string) {
  const now = new Date()
  const value = new Date(date)
  if (value.toDateString() === now.toDateString()) return 'Today'
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (value.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return 'Earlier'
}

export function NotificationsSheet({
  open,
  onOpenChange,
  userId,
  onCountChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string | null
  companyId?: string | null
  onCountChange?: (count: number) => void
}) {
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!userId) {
      setItems([])
      setLoading(false)
      return
    }
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(40)
    const rows = (data || []) as Notification[]
    setItems(rows)
    setLoading(false)
    onCountChange?.(rows.filter((row) => !row.is_read).length)
  }, [userId, onCountChange])

  useEffect(() => {
    if (!open) return
    load()
  }, [open, load])

  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`shell-notifications-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => load()
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, load])

  const markAllRead = async () => {
    if (!userId || !items.some((item) => !item.is_read)) return
    setItems((current) => current.map((item) => ({ ...item, is_read: true })))
    onCountChange?.(0)
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false)
  }

  const grouped = useMemo(() => {
    const buckets = new Map<string, Notification[]>()
    for (const item of items) {
      const key = groupLabel(item.created_at)
      buckets.set(key, [...(buckets.get(key) || []), item])
    }
    return Array.from(buckets.entries())
  }, [items])

  const unread = items.filter((item) => !item.is_read).length

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full border-l border-line bg-surface p-0 sm:max-w-[400px]">
        <div className="flex h-full flex-col">
          <SheetHeader className="border-b border-line px-5 py-4 text-left">
            <div className="flex items-center justify-between gap-3">
              <div>
                <SheetTitle className="text-[15px] font-semibold tracking-tight">Notifications</SheetTitle>
                <SheetDescription className="mt-0.5 text-xs text-muted-foreground">
                  {unread ? `${unread} unread` : 'You are up to date'}
                </SheetDescription>
              </div>
              <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-muted-foreground" onClick={markAllRead} disabled={!unread}>
                <CheckCheck className="h-3.5 w-3.5" /> Mark read
              </Button>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="space-y-3 p-5">
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className="flex gap-3">
                    <Skeleton className="h-9 w-9 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-2/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 py-16 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
                  <Bell className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">No notifications</p>
                <p className="mt-1 text-xs text-muted-foreground">Alerts about payments, approvals and your team appear here.</p>
              </div>
            ) : (
              <div>
                {grouped.map(([label, rows]) => (
                  <div key={label}>
                    <p className="sticky top-0 z-10 bg-surface/95 px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground backdrop-blur">
                      {label}
                    </p>
                    <div className="divide-y divide-line/70">
                      {rows.map((item) => {
                        const Icon = TYPE_ICON[item.type] || Info
                        const content = (
                          <div className={cn('flex gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2', !item.is_read && 'bg-primary/[0.03]')}>
                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start gap-2">
                                <p className="flex-1 text-[13px] font-medium leading-snug text-foreground">{item.title}</p>
                                {!item.is_read ? <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /> : null}
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.message}</p>
                              <p className="mt-1 text-[10px] text-faint">{formatRelativeTime(item.created_at)}</p>
                            </div>
                          </div>
                        )
                        return item.link ? (
                          <Link key={item.id} href={item.link} onClick={() => onOpenChange(false)} className="block">
                            {content}
                          </Link>
                        ) : (
                          <div key={item.id}>{content}</div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-line p-3">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/app/helpdesk" onClick={() => onOpenChange(false)}>Open help desk</Link>
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
