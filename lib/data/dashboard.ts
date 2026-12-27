import { supabase } from '@/lib/supabase'

export type DashboardInvoice = {
  id: string
  invoice_number: string
  customer_name: string
  total_amount: number
  paid_amount: number
  outstanding_amount: number | null
  status: string
  due_date: string
  invoice_date: string
}

export type DashboardPayment = {
  id: string
  direction: string
  gross_amount: number
  status: string
  initiated_at: string
  module: string | null
  description: string | null
  payment_method: string | null
}

export type DashboardExpense = {
  id: string
  description: string
  amount: number
  paid_amount?: number | null
  outstanding_amount?: number | null
  expense_date: string
  category: string
  status: string
}

export type DashboardCreditNote = {
  id: string
  invoice_id: string | null
  invoice_number: string | null
  amount: number
  credit_date: string
  status: string
  payment_id: string | null
  customer_name: string | null
  payment_method: string | null
}

export type DashboardData = {
  metrics: {
    collected: number
    collectedDelta: number | null
    outstanding: number
    outstandingCount: number
    expenses: number
    expensesDelta: number | null
    net: number
    revenue: number
    receivables: number
    payables: number
    overdue: number
    overdueCount: number
    clients: number
    employees: number
  }
  cashFlow: { label: string; collected: number; spent: number }[]
  composition: { name: string; value: number }[]
  invoices: DashboardInvoice[]
  payments: DashboardPayment[]
  expenses: DashboardExpense[]
  payroll: { id: string; status: string; period_start: string; period_end: string; total_net: number; employee_count: number }[]
  activity: { id: string; title: string; meta: string; time: string; href: string; tone: 'default' | 'success' | 'warning' | 'danger' | 'info'; kind: 'payment' | 'invoice' | 'expense' }[]
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function daysBetween(a: Date, b: Date) {
  return Math.max(0, Math.round((a.getTime() - b.getTime()) / 86_400_000))
}

export async function fetchDashboard({ companyId }: { companyId: string }): Promise<DashboardData> {
  const now = new Date()
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)

  const [invoicesRes, expensesRes, paymentsRes, creditNotesRes, payrollRes, customersRes, employeesRes] = await Promise.all([
    supabase
      .from('invoices')
      .select('id, invoice_number, customer_name, total_amount, paid_amount, outstanding_amount, status, due_date, invoice_date')
      .eq('company_id', companyId)
      .order('invoice_date', { ascending: false })
      .limit(2000),
    supabase
      .from('expenses')
      .select('id, description, amount, paid_amount, outstanding_amount, expense_date, category, status')
      .eq('company_id', companyId)
      .order('expense_date', { ascending: false })
      .limit(2000),
    supabase
      .from('payments')
      .select('id, direction, gross_amount, status, initiated_at, module, description, payment_method')
      .eq('company_id', companyId)
      .order('initiated_at', { ascending: false })
      .limit(2000),
    supabase
      .from('credit_notes')
      .select('id, invoice_id, invoice_number, amount, credit_date, status, payment_id, customer_name, payment_method')
      .eq('company_id', companyId)
      .eq('status', 'approved')
      .order('credit_date', { ascending: false })
      .limit(2000),
    supabase
      .from('payroll_runs')
      .select('id, status, period_start, period_end, total_net, employee_count')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(3),
    supabase.from('customers').select('id', { count: 'exact', head: true }).eq('company_id', companyId).in('role', ['customer', 'both']),
    supabase.from('company_employees').select('id', { count: 'exact', head: true }).eq('company_id', companyId),
  ])

  const invoices = (invoicesRes.data || []) as DashboardInvoice[]
  const expenses = (expensesRes.data || []) as DashboardExpense[]
  const payments = (paymentsRes.data || []) as DashboardPayment[]
  const creditNotes = (creditNotesRes.data || []) as DashboardCreditNote[]
  const payroll = (payrollRes.data || []) as DashboardData['payroll']

  const collectionPayments = payments.filter((p) => p.direction === 'collection' && p.status === 'success')
  const isCancelled = (status: string) => status === 'cancelled'
  const isDraft = (status: string) => status === 'draft' || status === 'pending'

  // Recognised documents only: a draft or cancelled invoice/expense is not yet
  // (or no longer) part of the business position.
  const recognisedInvoices = invoices.filter((i) => !isCancelled(i.status) && !isDraft(i.status))
  const recognisedExpenses = expenses.filter((e) => !isCancelled(e.status) && !isDraft(e.status))

  // Same formulas as the Invoices and Expenses pages, so a dashboard figure
  // reconciles with the page a user opens to check it. A standalone credit note
  // (no invoice) is other income/receipt — e.g. a commission earned — and counts
  // toward revenue and cash collected like any manually added revenue.
  const standaloneCreditIncome = creditNotes
    .filter((n) => !n.invoice_id)
    .reduce((sum, n) => sum + Number(n.amount || 0), 0)
  const collected = recognisedInvoices.reduce((sum, invoice) => sum + Number(invoice.paid_amount || 0), 0) + standaloneCreditIncome
  const revenue = recognisedInvoices.reduce((sum, invoice) => sum + Number(invoice.total_amount || 0), 0) + standaloneCreditIncome
  const expenseTotal = recognisedExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)
  // What customers still owe us vs. what we still owe suppliers/employees.
  const payables = recognisedExpenses
    .filter((e) => ['approved', 'partially_paid'].includes(e.status))
    .reduce((sum, e) => sum + Number(e.outstanding_amount ?? (Number(e.amount || 0) - Number(e.paid_amount || 0))), 0)

  const balance = (invoice: DashboardInvoice) =>
    Number(invoice.outstanding_amount ?? Number(invoice.total_amount || 0) - Number(invoice.paid_amount || 0))
  const openInvoices = invoices.filter((invoice) => ['approved', 'partially_paid', 'overdue'].includes(invoice.status))
  const outstanding = openInvoices.reduce((sum, invoice) => sum + balance(invoice), 0)
  const overdueInvoices = openInvoices.filter((invoice) => invoice.due_date && new Date(invoice.due_date) < now)

  const paymentIdsInCreditNotes = new Set(creditNotes.map((note) => note.payment_id).filter(Boolean))
  const cashFlow = Array.from({ length: 6 }).map((_, index) => {
    const date = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + index, 1)
    const key = monthKey(date)
    const noteReceipts = creditNotes
      .filter((note) => monthKey(new Date(note.credit_date)) === key)
      .reduce((sum, note) => sum + Number(note.amount || 0), 0)
    const otherReceipts = collectionPayments
      .filter((payment) => payment.module !== 'invoicing' && !paymentIdsInCreditNotes.has(payment.id) && monthKey(new Date(payment.initiated_at)) === key)
      .reduce((sum, payment) => sum + Number(payment.gross_amount || 0), 0)
    const spentInMonth = expenses
      .filter((e) => !isCancelled(e.status) && monthKey(new Date(e.expense_date)) === key)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0)
    return { label: MONTHS[date.getMonth()], collected: noteReceipts + otherReceipts, spent: spentInMonth }
  })

  const paid = invoices
    .filter((invoice) => invoice.status !== 'cancelled')
    .reduce((sum, invoice) => sum + Number(invoice.paid_amount || 0), 0)
  const overdue = overdueInvoices.reduce((sum, invoice) => sum + balance(invoice), 0)
  const notYetDue = outstanding - overdue
  const composition = [
    { name: 'Paid', value: paid },
    { name: 'Outstanding', value: Math.max(notYetDue, 0) },
    { name: 'Overdue', value: Math.max(overdue, 0) },
  ].filter((item) => item.value > 0)

  const activity: DashboardData['activity'] = [
    ...creditNotes.slice(0, 8).map((note) => ({
      id: `credit-${note.id}`,
      title: `Payment received${note.invoice_number ? ` · ${note.invoice_number}` : ''}`,
      meta: `${note.customer_name || 'Invoice collection'} · ${note.payment_method || 'Payment'}`,
      time: note.credit_date,
      href: '/app/accounting/invoices',
      tone: 'success' as const,
      kind: 'payment' as const,
    })),
    ...payments.slice(0, 8).map((payment) => ({
      id: `payment-${payment.id}`,
      title: payment.description || (payment.direction === 'collection' ? 'Payment collected' : 'Payment sent'),
      meta: `${payment.direction === 'collection' ? 'Received' : 'Sent'} · ${payment.module || payment.payment_method || 'Payments'}`,
      time: payment.initiated_at,
      href: '/app/payments',
      tone: payment.status === 'success' ? ('success' as const) : payment.status === 'failed' ? ('danger' as const) : ('warning' as const),
      kind: 'payment' as const,
    })),
    ...invoices.slice(0, 8).map((invoice) => ({
      id: `invoice-${invoice.id}`,
      title: `Invoice ${invoice.invoice_number}`,
      meta: `${invoice.customer_name} · ${invoice.status.replace(/_/g, ' ')}`,
      time: invoice.invoice_date,
      href: '/app/accounting/invoices',
      tone: invoice.status === 'paid' ? ('success' as const) : invoice.status === 'overdue' ? ('danger' as const) : ('info' as const),
      kind: 'invoice' as const,
    })),
    ...expenses.slice(0, 8).map((expense) => ({
      id: `expense-${expense.id}`,
      title: expense.description,
      meta: `${expense.category.replace(/_/g, ' ')} · ${expense.status}`,
      time: expense.expense_date,
      href: '/app/accounting/expenses',
      tone: expense.status === 'approved' ? ('success' as const) : expense.status === 'rejected' ? ('danger' as const) : ('warning' as const),
      kind: 'expense' as const,
    })),
  ]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 10)

  return {
    metrics: {
      collected,
      collectedDelta: null,
      outstanding,
      outstandingCount: openInvoices.length,
      expenses: expenseTotal,
      expensesDelta: null,
      // Accrual position: revenue invoiced (incl. what customers still owe)
      // minus expenses recognised (incl. what we still owe). Equals
      // net cash + receivables − payables.
      net: revenue - expenseTotal,
      revenue,
      receivables: outstanding,
      payables,
      overdue,
      overdueCount: overdueInvoices.length,
      clients: customersRes.count || 0,
      employees: employeesRes.count || 0,
    },
    cashFlow,
    composition,
    invoices,
    payments,
    expenses,
    payroll,
    activity,
  }
}

export function attentionFromDashboard(data: DashboardData, extras?: { licenceDays?: number | null; pendingExpenses?: number }) {
  const items: { id: string; label: string; description?: string; count?: number | string; href: string; tone: 'warning' | 'danger' | 'info' | 'neutral' }[] = []
  if (data.metrics.overdueCount) {
    items.push({
      id: 'overdue',
      label: 'Overdue invoices',
      description: `UGX ${Math.round(data.metrics.overdue).toLocaleString()} past due`,
      count: data.metrics.overdueCount,
      href: '/app/accounting/invoices',
      tone: 'danger',
    })
  }
  const pendingExpenses = extras?.pendingExpenses ?? data.expenses.filter((expense) => expense.status === 'pending').length
  if (pendingExpenses) {
    items.push({ id: 'expenses', label: 'Expenses to approve', count: pendingExpenses, href: '/app/accounting/expenses', tone: 'warning' })
  }
  const failed = data.payments.filter((payment) => payment.status === 'failed').length
  if (failed) items.push({ id: 'failed', label: 'Failed payments', count: failed, href: '/app/payments', tone: 'danger' })
  if (typeof extras?.licenceDays === 'number' && extras.licenceDays <= 14) {
    items.push({ id: 'licence', label: 'Licence renewal', description: `${extras.licenceDays} days remaining`, href: '/app/settings/billing', tone: extras.licenceDays <= 3 ? 'danger' : 'warning' })
  }
  const payrollDraft = data.payroll.find((run) => run.status === 'draft')
  if (payrollDraft) items.push({ id: 'payroll', label: 'Payroll needs review', description: `${payrollDraft.employee_count || 0} employees`, href: '/app/hr/payroll', tone: 'info' })
  return items
}

export function daysUntil(date: string | null | undefined) {
  if (!date) return null
  return daysBetween(new Date(date), new Date())
}

export type WorkspaceOverview = {
  subscription: { status: string | null; tier: string | null } | null
  storage: { used: number; total: number } | null
  fund: {
    fund_name: string | null
    currency: string
    nav_per_unit: number
    total_assets: number
    total_liabilities: number
    trailing_annual_return: number
  } | null
  ecosystemToday: number
  activity: { id: string; action: string; resource_type: string | null; created_at: string }[]
}

export async function fetchWorkspaceOverview({ companyId }: { companyId: string }): Promise<WorkspaceOverview> {
  const today = new Date().toISOString().split('T')[0]
  const [subscriptionRes, storageRes, fundRes, ecosystemRes, activityRes] = await Promise.all([
    supabase
      .from('company_subscriptions')
      .select('status, tier')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('storage_usage')
      .select('used_storage_bytes, total_storage_bytes')
      .eq('company_id', companyId)
      .maybeSingle(),
    supabase
      .from('workspace_funds')
      .select('fund_name, currency, nav_per_unit, total_assets, total_liabilities, trailing_annual_return')
      .eq('company_id', companyId)
      .maybeSingle(),
    supabase
      .from('ecosystem_events')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .gte('created_at', today),
    supabase
      .from('activity_logs')
      .select('id, action, resource_type, created_at')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(8),
  ])

  return {
    subscription: subscriptionRes.data
      ? { status: subscriptionRes.data.status, tier: subscriptionRes.data.tier }
      : null,
    storage: storageRes.data
      ? {
          used: (storageRes.data.used_storage_bytes || 0) / (1024 * 1024 * 1024),
          total: (storageRes.data.total_storage_bytes || 0) / (1024 * 1024 * 1024),
        }
      : null,
    fund: fundRes.data
      ? {
          fund_name: fundRes.data.fund_name,
          currency: fundRes.data.currency || 'UGX',
          nav_per_unit: Number(fundRes.data.nav_per_unit || 1),
          total_assets: Number(fundRes.data.total_assets || 0),
          total_liabilities: Number(fundRes.data.total_liabilities || 0),
          trailing_annual_return: Number(fundRes.data.trailing_annual_return || 0),
        }
      : null,
    ecosystemToday: ecosystemRes.count || 0,
    activity: (activityRes.data || []) as WorkspaceOverview['activity'],
  }
}
