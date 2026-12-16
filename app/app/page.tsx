'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { useLicense } from '@/lib/lic/useLicense'
import { TIER_LABELS } from '@/lib/lic/features'
import { profileFor } from '@/lib/industries'
import { useCompanyQuery } from '@/lib/data/query'
import { attentionFromDashboard, fetchDashboard, fetchWorkspaceOverview } from '@/lib/data/dashboard'
import { formatMoney, formatRelativeTime } from '@/lib/format'
import { PageHeader } from '@/components/product/page-header'
import { SectionCard } from '@/components/product/section-card'
import { ChartCard } from '@/components/product/chart-card'
import { MonthSummary } from '@/components/product/month-summary'
import { CashFlowChart, DonutChart } from '@/components/product/charts'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { AttentionList } from '@/components/product/attention-list'
import { ActivityFeed } from '@/components/product/activity-feed'
import { HealthList } from '@/components/product/health-list'
import { StatusBadge } from '@/components/product/status-badge'
import { PageSkeleton } from '@/components/product/skeletons'
import { MoneyCell, DateCell } from '@/components/product/cells'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import {
  ArrowUpRight,
  Banknote,
  BarChart3,
  CalendarOff,
  CreditCard,
  FileText,
  HardDrive,
  Headphones,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react'

const QUICK_ACTIONS = [
  { label: 'New invoice', href: '/app/accounting/invoices?new=1', icon: FileText },
  { label: 'Add client', href: '/app/clients?new=1', icon: Users },
  { label: 'Record expense', href: '/app/accounting/expenses?new=1', icon: Wallet },
  { label: 'Run payroll', href: '/app/hr/payroll', icon: Banknote },
  { label: 'Request leave', href: '/app/hr/leave', icon: CalendarOff },
  { label: 'Help desk', href: '/app/helpdesk', icon: Headphones },
]

export default function DashboardPage() {
  const { user, company } = useAuth()
  const { industry, tier, daysRemaining, badge } = useLicense()
  const profile = profileFor(industry)

  const dashboard = useCompanyQuery(['dashboard'], fetchDashboard, { staleTime: 60_000, refetchInterval: 90_000 })
  const overview = useCompanyQuery(['workspace-overview'], fetchWorkspaceOverview, { staleTime: 120_000 })

  const data = dashboard.data
  const workspace = overview.data
  const firstName = user?.full_name?.split(' ')[0] || 'there'
  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }, [])

  const refresh = async () => {
    await Promise.all([dashboard.refetch(), overview.refetch()])
    toast.success('Dashboard refreshed')
  }

  if (dashboard.isLoading && !data) return <PageSkeleton />

  if (dashboard.isError) {
    return (
      <div className="mx-auto max-w-[1440px] p-6 lg:p-8">
        <SectionCard title="Dashboard unavailable">
          <div className="flex flex-col items-start gap-3 py-4">
            <p className="text-sm text-muted-foreground">{dashboard.error?.message || 'Could not load your workspace data.'}</p>
            <Button size="sm" onClick={() => dashboard.refetch()}>Try again</Button>
          </div>
        </SectionCard>
      </div>
    )
  }

  if (!data) return null

  const attention = attentionFromDashboard(data, { licenceDays: daysRemaining })

  const invoiceColumns: DataTableColumn<(typeof data.invoices)[number]>[] = [
    {
      key: 'invoice',
      header: 'Invoice',
      cell: (invoice) => (
        <div className="min-w-0">
          <p className="font-medium text-foreground">{invoice.invoice_number}</p>
          <p className="truncate text-[11px] text-muted-foreground">{invoice.customer_name}</p>
        </div>
      ),
    },
    { key: 'due', header: 'Due', cell: (invoice) => <DateCell value={invoice.due_date} /> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (invoice) => <MoneyCell value={invoice.total_amount} /> },
    { key: 'status', header: 'Status', align: 'right', cell: (invoice) => <StatusBadge status={invoice.status} /> },
  ]

  const storagePercent = workspace?.storage && workspace.storage.total > 0 ? (workspace.storage.used / workspace.storage.total) * 100 : 0

  return (
    <div className="mx-auto max-w-[1440px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Command center"
        title={`${greeting}, ${firstName}`}
        meta={
          <>
            <span>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <span className="h-1 w-1 rounded-full bg-faint" />
            <span>{company?.name || 'Workspace'}</span>
            <span className="h-1 w-1 rounded-full bg-faint" />
            <span className="capitalize">{profile.label || 'Business'} workspace</span>
            <span className="h-1 w-1 rounded-full bg-faint" />
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse-soft" /> Live</span>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={refresh} disabled={dashboard.isFetching} className="h-9 rounded-full">
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${dashboard.isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button asChild size="sm" className="h-9 rounded-full">
              <Link href="/app/accounting/invoices?new=1">
                <FileText className="mr-1.5 h-3.5 w-3.5" /> New invoice
              </Link>
            </Button>
          </>
        }
      />

      <MonthSummary
        period="All time"
        net={data.metrics.net}
        collected={data.metrics.collected}
        spent={data.metrics.expenses}
        outstanding={data.metrics.outstanding}
        overdue={data.metrics.overdue}
        openInvoices={data.metrics.outstandingCount}
        clients={data.metrics.clients}
        employees={data.metrics.employees}
        delta={data.metrics.collectedDelta}
        cashFlow={data.cashFlow}
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Shortcuts</span>
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.label}
            href={action.href}
            className="group inline-flex items-center gap-2 rounded-full border border-line/70 bg-surface px-3 py-1.5 text-[11px] font-medium text-muted-foreground shadow-soft transition-colors hover:border-line-strong hover:text-foreground"
          >
            <action.icon className="h-3.5 w-3.5 text-faint transition-colors group-hover:text-primary" />
            {action.label}
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-12">
        <ChartCard
          className="xl:col-span-8"
          title="Cash flow"
          description="Collections and spending, last six months"
          action={<Badge variant="secondary" className="text-[10px] font-medium">6 months</Badge>}
          empty={data.cashFlow.every((point) => !point.collected && !point.spent)}
        >
          <CashFlowChart data={data.cashFlow} />
          <div className="mt-3 flex items-center gap-4 border-t border-line pt-3">
            <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><span className="h-2 w-2 rounded-full bg-chart-1" /> Collected</span>
            <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><span className="h-2 w-2 rounded-full bg-chart-3" /> Spent</span>
            <Link href="/app/payments" className="ml-auto flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">Payments <ArrowUpRight className="h-3 w-3" /></Link>
          </div>
        </ChartCard>

        <SectionCard
          className="xl:col-span-4"
          title="Needs attention"
          description="Items that need a decision"
          action={<Badge variant="secondary" className="text-[10px] font-medium">{attention.length}</Badge>}
          noPadding
        >
          <AttentionList items={attention} />
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="Recent invoices"
          description="Latest billing activity"
          action={<Link href="/app/accounting/invoices" className="text-[11px] font-medium text-primary hover:underline">View all</Link>}
          noPadding
        >
          <DataTable
            variant="flush"
            data={data.invoices.slice(0, 6)}
            columns={invoiceColumns}
            getRowId={(invoice) => invoice.id}
            rowHref={() => '/app/accounting/invoices'}
            density="compact"
            empty={{ title: 'No invoices yet', description: 'Create your first invoice to start tracking revenue.', action: <Button asChild size="sm"><Link href="/app/accounting/invoices?new=1">New invoice</Link></Button> }}
            mobileCard={(invoice) => (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{invoice.invoice_number}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{invoice.customer_name}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <MoneyCell value={invoice.total_amount} />
                  <StatusBadge status={invoice.status} />
                </div>
              </div>
            )}
          />
        </SectionCard>

        <div className="space-y-4 xl:col-span-4">
          <SectionCard title="Activity" action={<Badge variant="secondary" className="text-[10px] font-medium">{data.activity.length}</Badge>}>
            <ActivityFeed
              compact
              items={data.activity.map((item) => ({
                id: item.id,
                title: item.title,
                meta: item.meta,
                time: formatRelativeTime(item.time),
                href: item.href,
                tone: item.tone,
                icon: item.kind === 'payment' ? <CreditCard className="h-3.5 w-3.5" /> : item.kind === 'invoice' ? <FileText className="h-3.5 w-3.5" /> : <Wallet className="h-3.5 w-3.5" />,
              }))}
            />
          </SectionCard>

          <SectionCard title="Workspace health" noPadding>
            <HealthList
              items={[
                { id: 'plan', label: 'Plan', value: TIER_LABELS[tier], status: 'active', statusLabel: badge ? 'Verified' : 'Active', href: '/app/settings/license' },
                { id: 'subscription', label: 'Subscription', value: workspace?.subscription?.tier || '—', status: workspace?.subscription?.status || 'inactive', href: '/app/settings/subscription' },
                { id: 'team', label: 'Team members', value: data.metrics.employees, status: 'active', statusLabel: 'Members', href: '/app/hr/employees' },
                { id: 'storage', label: 'Storage', value: workspace?.storage ? `${workspace.storage.used.toFixed(1)} / ${workspace.storage.total.toFixed(0)} GB` : '—', progress: storagePercent, href: '/app/settings/company' },
              ]}
            />
          </SectionCard>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <SectionCard title="Receivables" description="Invoice mix" action={<BarChart3 className="h-3.5 w-3.5 text-faint" />}>
          <DonutChart data={data.composition} height={168} valueFormatter={(value) => formatMoney(value, 'UGX', true)} />
          <div className="mt-2 space-y-1.5">
            {data.composition.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-muted-foreground"><span className={`h-1.5 w-1.5 rounded-full ${index === 0 ? 'bg-chart-1' : index === 1 ? 'bg-chart-2' : 'bg-chart-3'}`} />{item.name}</span>
                <span className="font-mono tabular-nums text-foreground">{formatMoney(item.value, 'UGX', true)}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Subscription" action={<StatusBadge status={workspace?.subscription?.status || 'inactive'} />}>
          <p className="text-2xl font-semibold capitalize tracking-tight">{workspace?.subscription?.tier ? TIER_LABELS[workspace.subscription.tier as keyof typeof TIER_LABELS] || workspace.subscription.tier : TIER_LABELS[tier]}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{data.metrics.employees} team members · {workspace?.subscription?.status || 'No subscription'}</p>
          <Button asChild variant="outline" size="sm" className="mt-4 w-full rounded-full">
            <Link href="/app/settings/subscription">Manage plan</Link>
          </Button>
        </SectionCard>

        <SectionCard title="Storage" action={<HardDrive className="h-3.5 w-3.5 text-faint" />}>
          <p className="text-2xl font-semibold tabular-nums">{workspace?.storage ? workspace.storage.used.toFixed(1) : '0.0'}<span className="ml-1 text-xs font-medium text-muted-foreground">GB</span></p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">of {workspace?.storage ? workspace.storage.total.toFixed(0) : '0'} GB used</p>
          <Progress value={storagePercent} className="mt-4 h-1.5" />
          <p className="mt-2 text-[11px] text-muted-foreground">{storagePercent.toFixed(0)}% of your plan</p>
        </SectionCard>
      </div>
    </div>
  )
}
