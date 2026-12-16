'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { PageHeader } from '@/components/product/page-header'
import { MetricCard } from '@/components/product/metric-card'
import { SectionCard } from '@/components/product/section-card'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell } from '@/components/product/cells'
import { Button } from '@/components/ui/button'
import { formatMoney } from '@/lib/format'
import { AlertCircle, ArrowRight, Banknote, DollarSign, FileText, Receipt, TrendingUp } from 'lucide-react'

export default function AccountingDashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ revenue: 0, expenses: 0, margin: 0, outstandingCount: 0, outstandingAmount: 0 })
  const [recentInvoices, setRecentInvoices] = useState<any[]>([])

  useEffect(() => {
    const load = async () => {
      try {
        const ctx = await getSessionContext()
        if (!ctx?.companyId) return
        const [invRes, expRes] = await Promise.all([
          supabase.from('invoices').select('id, invoice_number, customer_name, total_amount, paid_amount, status, created_at').eq('company_id', ctx.companyId).order('created_at', { ascending: false }),
          supabase.from('expenses').select('amount').eq('company_id', ctx.companyId),
        ])
        const invoices = invRes.data || []
        const expensesRows = expRes.data || []
        const revenue = invoices.filter((i) => ['paid', 'partially_paid'].includes(i.status)).reduce((s, i) => s + Number(i.paid_amount || 0), 0)
        const totalExpenses = expensesRows.reduce((s, e) => s + Number(e.amount || 0), 0)
        const outstanding = invoices.filter((i) => ['approved', 'overdue', 'partially_paid'].includes(i.status))
        setStats({
          revenue,
          expenses: totalExpenses,
          margin: revenue > 0 ? ((revenue - totalExpenses) / revenue) * 100 : 0,
          outstandingCount: outstanding.length,
          outstandingAmount: outstanding.reduce((s, i) => s + Math.max(Number(i.total_amount || 0) - Number(i.paid_amount || 0), 0), 0),
        })
        setRecentInvoices(invoices.slice(0, 6))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const columns: DataTableColumn<any>[] = [
    { key: 'invoice', header: 'Invoice', cell: (invoice) => <div><p className="font-mono text-[12px] font-medium">{invoice.invoice_number}</p><p className="text-[10px] text-muted-foreground">{invoice.customer_name}</p></div> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (invoice) => <MoneyCell value={invoice.total_amount} /> },
    { key: 'status', header: 'Status', align: 'right', cell: (invoice) => <StatusBadge status={invoice.status} /> },
  ]

  return (
    <div className="mx-auto max-w-[1440px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Books"
        title="Accounting"
        meta={<><span>Revenue, spending and receivables</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{stats.outstandingCount} open invoices</span></>}
        actions={<Button asChild size="sm" className="h-9"><Link href="/app/accounting/invoices"><FileText className="mr-1.5 h-3.5 w-3.5" /> New invoice</Link></Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <MetricCard label="Revenue" value={formatMoney(stats.revenue, 'UGX', true)} icon={DollarSign} tone="success" hint="Collected" />
        <MetricCard label="Expenses" value={formatMoney(stats.expenses, 'UGX', true)} icon={Receipt} tone="warning" hint="All recorded" />
        <MetricCard label="Profit margin" value={`${stats.margin.toFixed(1)}%`} icon={TrendingUp} tone={stats.margin >= 0 ? 'success' : 'danger'} hint="Revenue minus expenses" />
        <MetricCard label="Outstanding" value={formatMoney(stats.outstandingAmount, 'UGX', true)} icon={AlertCircle} tone={stats.outstandingAmount ? 'warning' : 'default'} hint={`${stats.outstandingCount} open`} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <SectionCard className="xl:col-span-2" title="Recent invoices" description="Latest billing activity" action={<Link href="/app/accounting/invoices" className="flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">View all <ArrowRight className="h-3 w-3" /></Link>} noPadding>
          <DataTable data={recentInvoices} columns={columns} getRowId={(invoice) => invoice.id} loading={loading} density="compact" empty={{ title: 'No invoices yet', description: 'Create an invoice to start tracking revenue.' }} />
        </SectionCard>

        <SectionCard title="Quick actions" description="Move the books forward">
          <div className="grid gap-1.5">
            {[
              { href: '/app/accounting/invoices', label: 'Invoices', icon: FileText },
              { href: '/app/accounting/expenses', label: 'Expenses', icon: Receipt },
              { href: '/app/accounting/credit-notes', label: 'Credit notes', icon: Banknote },
              { href: '/app/accounting/debit-notes', label: 'Debit notes', icon: Banknote },
              { href: '/app/accounting/vat', label: 'VAT', icon: TrendingUp },
            ].map((action) => (
              <Link key={action.href} href={action.href} className="group flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2.5 transition-colors hover:border-line-strong hover:bg-surface-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary"><action.icon className="h-3.5 w-3.5" /></div>
                <span className="flex-1 text-[12px] font-medium">{action.label}</span>
                <ArrowRight className="h-3 w-3 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
