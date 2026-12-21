'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { ShoppingCart, TrendingUp, Users, DollarSign, ClipboardList, Percent } from 'lucide-react'
import { getSessionContext } from '@/lib/company-context'
import { supabase } from '@/lib/supabase'
import { isPlatformAdmin } from '@/lib/platform-admin'

type Stats = {
  sales: number
  orders: number
  teamCommissions: number
  platformCommission: number
}

const EMPTY: Stats = { sales: 0, orders: 0, teamCommissions: 0, platformCommission: 0 }

function money(value: number) {
  return `UGX ${Math.round(value).toLocaleString()}`
}

export default function SalesDashboard() {
  const [stats, setStats] = useState<Stats>(EMPTY)
  const [superAdmin, setSuperAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const ctx = await getSessionContext()
      if (!ctx?.companyId) {
        if (!cancelled) setLoading(false)
        return
      }

      const [{ data: orders }, { data: commissions }, { data: user }] = await Promise.all([
        supabase.from('sales_orders').select('total_amount').eq('company_id', ctx.companyId),
        supabase.from('sales_commissions').select('commission_amount').eq('company_id', ctx.companyId),
        supabase.from('users').select('role, is_active').eq('id', ctx.userId).maybeSingle(),
      ])

      const isSuperAdmin = isPlatformAdmin({ email: ctx.email, role: user?.role, is_active: user?.is_active })
      let platformCommission = 0

      if (isSuperAdmin) {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await fetch('/api/admin/settlements', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session?.access_token || ''}`,
          },
          body: JSON.stringify({ action: 'summary' }),
        })
        const payload = await res.json().catch(() => ({}))
        platformCommission = Number(payload?.totals?.commission || 0)
      }

      if (!cancelled) {
        setStats({
          sales: (orders || []).reduce((sum, row) => sum + Number(row.total_amount || 0), 0),
          orders: (orders || []).length,
          teamCommissions: (commissions || []).reduce((sum, row) => sum + Number(row.commission_amount || 0), 0),
          platformCommission,
        })
        setSuperAdmin(isSuperAdmin)
        setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  const cards = [
    { label: 'Total Sales', value: loading ? '-' : money(stats.sales), icon: ShoppingCart, gradient: 'from-emerald-500 to-green-600' },
    { label: 'Orders', value: loading ? '-' : String(stats.orders), icon: ClipboardList, gradient: 'from-blue-500 to-blue-600' },
    { label: 'Team Commissions', value: loading ? '-' : money(stats.teamCommissions), icon: Users, gradient: 'from-violet-500 to-purple-600' },
    ...(superAdmin ? [{ label: 'Commission Revenue', value: loading ? '-' : money(stats.platformCommission), icon: Percent, gradient: 'from-rose-500 to-pink-600' }] : []),
    { label: 'Revenue', value: loading ? '-' : money(stats.sales + stats.platformCommission), icon: DollarSign, gradient: 'from-amber-500 to-orange-500' },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Sales & Marketing</h1>
      </div>

      <div className={`grid grid-cols-2 gap-4 mb-6 stagger-children ${superAdmin ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
        {cards.map((stat) => (
          <Card key={stat.label} className="stat-card p-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-sm flex-shrink-0`}>
                <stat.icon className="w-4.5 h-4.5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold text-foreground truncate tracking-tight">{stat.value}</p>
                <p className="text-[11px] text-muted-foreground font-medium">{stat.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Quick Actions</h2>
          <div className="space-y-2">
            {[
              { href: '/app/sales/orders', label: 'Create Sales Order', icon: ShoppingCart },
              { href: '/app/sales/commissions', label: 'Process Commission', icon: DollarSign },
              { href: '/app/affiliate', label: 'Manage Affiliates', icon: Users },
              { href: '/app/sales/orders', label: 'View Reports', icon: TrendingUp },
            ].map((action) => (
              <Link key={action.label} href={action.href} className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/50 transition-all group">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/15 transition-colors">
                  <action.icon className="w-4 h-4 text-primary" />
                </div>
                <p className="text-sm font-medium text-foreground">{action.label}</p>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-border/30">
            <h2 className="text-sm font-semibold text-foreground">Top Sales</h2>
          </div>
          <div className="p-5">
            <div className="flex flex-col items-center justify-center py-10">
              <div className="w-14 h-14 rounded-2xl bg-muted/40 flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-muted-foreground/25" />
              </div>
              <p className="text-sm text-muted-foreground font-medium">No sales data yet</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
