'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { apiJson } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Plus, Download, Search, Eye, DollarSign, Users, Calculator,
  Banknote, TrendingDown, CheckCircle, Clock, ArrowRight, Landmark, Zap,
  Edit, RotateCcw,
} from 'lucide-react'
import Link from 'next/link'
import { logEcosystemEvent, autoContributeFromPayroll } from '@/lib/ecosystem'
import { createPayrollRun, approvePayrollRun, calcPAYE } from '@/lib/payroll'
import PaymentModal from '@/components/payment-modal'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { MoneyCell, UserCell } from '@/components/product/cells'
import { StatusBadge } from '@/components/product/status-badge'

const PAYE_BANDS = [
  { lower: 0, upper: 235000, rate: 0.00 },
  { lower: 235000, upper: 335000, rate: 0.10 },
  { lower: 335000, upper: 410000, rate: 0.20 },
  { lower: 410000, upper: 10000000, rate: 0.30 },
  { lower: 10000000, upper: Infinity, rate: 0.40 },
]

const statusCfg: Record<string, { label: string; bg: string; text: string; border: string }> = {
  draft: { label: 'Draft', bg: 'bg-muted/50', text: 'text-muted-foreground', border: 'border-border' },
  processing: { label: 'Processing', bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  processed: { label: 'Processed', bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  completed: { label: 'Completed', bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  pending: { label: 'Pending', bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
}

export default function PayrollPage() {
  const [employees, setEmployees] = useState<any[]>([])
  const [structures, setStructures] = useState<Record<string, number>>({})
  const [expenseMap, setExpenseMap] = useState<Record<string, { paid: number; balance: number; status: string; amount: number; items: any[] }>>({})
  const [payslipMap, setPayslipMap] = useState<Record<string, { pointsAdj: number }>>({})
  const [loading, setLoading] = useState(true)
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [ecosystemMsg, setEcosystemMsg] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [payEmployee, setPayEmployee] = useState<any | null>(null)
  // Per-employee manual overrides for NSSF and PAYE (keyed by employee id)
  const [overrides, setOverrides] = useState<Record<string, { nssf: number; paye: number; nssfExempt: boolean; payeExempt: boolean }>>({})

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const context = await getSessionContext()
      if (!context?.companyId) return
      setCompanyId(context.companyId)
      setUserId(context.userId)

      const { data: emps } = await supabase
          .from('company_employees')
          .select('id, user_id, salary, users(full_name, phone), company_roles(name), nssf_exempt, paye_exempt')
          .eq('company_id', context.companyId)
          .eq('status', 'active')

      setEmployees(emps || [])

      // The salary structure is the source of truth; the static `salary` column
      // is only a legacy fallback. Build a gross-pay map from current structures.
      const { data: structs } = await supabase
        .from('salary_structures')
        .select('employee_id, basic_salary, housing_allowance, transport_allowance, medical_allowance, other_allowances')
        .eq('company_id', context.companyId)
        .eq('is_current', true)
      const map: Record<string, number> = {}
      for (const s of structs || []) {
        const other = s.other_allowances && typeof s.other_allowances === 'object'
          ? Object.values(s.other_allowances as Record<string, number>).reduce((sum, v) => sum + Number(v || 0), 0)
          : 0
        map[s.employee_id] = Number(s.basic_salary || 0) + Number(s.housing_allowance || 0) +
          Number(s.transport_allowance || 0) + Number(s.medical_allowance || 0) + other
      }
      setStructures(map)

      // Current-period salary expense per employee, so a partially paid salary
      // shows the remaining balance and can be paid off from here.
      const now = new Date()
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
      const { data: exps } = await supabase
        .from('expenses')
        .select('payroll_employee_id, amount, paid_amount, outstanding_amount, status, items')
        .eq('company_id', context.companyId)
        .eq('category', 'salaries')
        .eq('payroll_period_start', periodStart)
      const expMap: Record<string, { paid: number; balance: number; status: string; amount: number; items: any[] }> = {}
      for (const e of exps || []) {
        const empId = (e as any).payroll_employee_id
        if (!empId) continue
        const amount = Number((e as any).amount || 0)
        const paid = Number((e as any).paid_amount || 0)
        const outstanding = (e as any).outstanding_amount
        const balance = outstanding != null ? Number(outstanding) : Math.max(amount - paid, 0)
        expMap[empId] = { paid, balance, status: String((e as any).status || ''), amount, items: Array.isArray((e as any).items) ? (e as any).items : [] }
      }
      setExpenseMap(expMap)

      // Points adjustment recorded on this period's payslips (added to / deducted
      // from the salary).
      const { data: slips } = await supabase
        .from('payroll_records')
        .select('employee_id, points_adjustment_ugx')
        .eq('company_id', context.companyId)
        .eq('payroll_period_start', periodStart)
      const slipMap: Record<string, { pointsAdj: number }> = {}
      for (const s of slips || []) {
        slipMap[(s as any).employee_id] = { pointsAdj: Number((s as any).points_adjustment_ugx || 0) }
      }
      setPayslipMap(slipMap)
    } catch (err) {
      console.error('Failed to load payroll data:', err)
    } finally {
      setLoading(false)
    }
  }

  const payrollData = employees.map(emp => {
    const gross = structures[emp.id] ?? Number(emp.salary || 0)
    const ov = overrides[emp.id]
    // Gracefully handle missing columns until the migration is applied.
    const nssfExempt = ov?.nssfExempt ?? Boolean(emp.nssf_exempt || false)
    const payeExempt = ov?.payeExempt ?? Boolean(emp.paye_exempt || false)
    // When an override exists it takes precedence; otherwise fall back to
    // the employee record's exemption flags.
    const { nssf, paye, net } = calcPAYE(gross, {
      nssf: ov ? (ov.nssfExempt ? 0 : ov.nssf) : (nssfExempt ? 0 : undefined),
      paye: ov ? (ov.payeExempt ? 0 : ov.paye) : (payeExempt ? 0 : undefined),
    })
    const exp = expenseMap[emp.id]
    // The current period's salary was fixed when its expense was raised (at the
    // start of the month). A later salary change only applies to the next period,
    // so if this period already has an expense, show that evaluated salary and
    // its paid/balance instead of recomputing from the live structure.
    let rowGross = gross
    let rowNssf = nssf
    let rowPaye = paye
    let rowNet = net
    if (exp) {
      const items = exp.items || []
      const grossItems = items.filter((i: any) => Number(i.amount) > 0 && !/net salary/i.test(String(i.name || '')))
      const g = grossItems.reduce((s: number, i: any) => s + Number(i.amount || 0), 0)
      rowGross = g > 0 ? g : Number(exp.amount)
      rowNssf = items.filter((i: any) => /nssf/i.test(String(i.name || ''))).reduce((s: number, i: any) => s + Math.abs(Number(i.amount || 0)), 0)
      rowPaye = items.filter((i: any) => /paye/i.test(String(i.name || ''))).reduce((s: number, i: any) => s + Math.abs(Number(i.amount || 0)), 0)
      rowNet = Number(exp.amount)
    }
    const paid = exp ? exp.paid : 0
    const pointsAdj = payslipMap[emp.id]?.pointsAdj || 0
    const netPay = Math.max(Math.round(rowNet + pointsAdj), 0)
    const balance = exp ? exp.balance : netPay
    const payStatus = exp ? exp.status : 'approved'
    return { ...emp, gross: rowGross, nssf: rowNssf, paye: rowPaye, net: rowNet, nssfExempt, payeExempt, paid, balance, pointsAdj, netPay, payStatus }
  })

  const totals = payrollData.reduce(
    (acc, e) => ({
      gross: acc.gross + e.gross,
      nssf: acc.nssf + e.nssf,
      paye: acc.paye + e.paye,
      net: acc.net + e.net,
      paid: acc.paid + e.paid,
      balance: acc.balance + e.balance,
      pointsAdj: acc.pointsAdj + e.pointsAdj,
    }),
    { gross: 0, nssf: 0, paye: 0, net: 0, paid: 0, balance: 0, pointsAdj: 0 }
  )

  const formatUGX = (n: number) => `UGX ${n.toLocaleString('en-US', { minimumFractionDigits: 0 })}`

  const payrollColumns: DataTableColumn<any>[] = [
    { key: 'employee', header: 'Employee', cell: (row: any) => <UserCell name={row.users?.full_name || 'Employee'} secondary={row.company_roles?.name || undefined} /> },
    { key: 'gross', header: 'Gross', align: 'right', cell: (row: any) => <MoneyCell value={row.gross} /> },
    { key: 'nssf', header: 'NSSF', align: 'right', cell: (row: any) => <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{row.nssf ? `-${formatUGX(row.nssf)}` : '—'}</span> },
    { key: 'paye', header: 'PAYE', align: 'right', cell: (row: any) => <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{row.paye ? `-${formatUGX(row.paye)}` : '—'}</span> },
    { key: 'points', header: 'Points', align: 'right', cell: (row: any) => <span className={`font-mono text-[12px] tabular-nums ${row.pointsAdj < 0 ? 'text-danger' : row.pointsAdj > 0 ? 'text-success' : 'text-muted-foreground'}`}>{row.pointsAdj ? `${row.pointsAdj > 0 ? '+' : ''}${formatUGX(row.pointsAdj)}` : '—'}</span> },
    { key: 'net', header: 'Net Pay', align: 'right', cell: (row: any) => <MoneyCell value={row.netPay} /> },
    { key: 'paid', header: 'Paid', align: 'right', cell: (row: any) => <MoneyCell value={row.paid} /> },
    { key: 'balance', header: 'Balance', align: 'right', cell: (row: any) => <span className={`font-mono text-[12px] font-medium tabular-nums ${row.balance > 0 ? 'text-warning' : 'text-muted-foreground'}`}>{formatUGX(row.balance)}</span> },
    { key: 'status', header: 'Status', align: 'right', cell: (row: any) => <StatusBadge status={row.payStatus} /> },
    { key: 'pay', header: '', align: 'right', width: '96px', cell: (row: any) => row.netPay > 0.005 ? <button onClick={() => setPayEmployee(row)} className="text-[10px] font-medium px-2.5 py-1 rounded bg-success-soft text-success hover:bg-success/10">Pay</button> : <span className="text-[10px] text-muted-foreground">Paid</span> },
  ]

  const processPayroll = async () => {
    if (!companyId || !userId || payrollData.length === 0) return
    setProcessing(true)
    let totalContributed = 0
    let contributorCount = 0

    // 1. Persist this month's payslips as a real payroll run.
    const now = new Date()
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10)
    const run = await createPayrollRun({ companyId, periodStart, periodEnd, userId })
    if (run.error) {
      setEcosystemMsg(run.error)
      setTimeout(() => setEcosystemMsg(null), 8000)
      setProcessing(false)
      return
    }
    // 2. Approve it, which posts the payroll journal to the ledger.
    await approvePayrollRun(run.runId!, userId)

    for (const emp of payrollData) {
      const result = await autoContributeFromPayroll({
        companyId,
        employeeId: emp.id,
        netPay: emp.net,
        userId,
      })
      if (result) {
        totalContributed += result.grossContrib
        contributorCount++
      }
    }

    await logEcosystemEvent({
      companyId,
      eventType: 'payroll_processed',
      sourceTable: 'company_employees',
      sourceId: companyId,
      payload: { employee_count: payrollData.length, total_gross: totals.gross, total_net: totals.net, fund_contributions: totalContributed },
    })

    setEcosystemMsg(`Payroll run created for ${run.count} employee(s) and posted to the ledger.${contributorCount > 0 ? ` ${contributorCount} auto-contributed UGX ${totalContributed.toLocaleString()} to the fund.` : ''}`)
    setTimeout(() => setEcosystemMsg(null), 8000)
    setProcessing(false)

    // Email each employee their payslip (PDF attached) automatically.
    void notifyPayslips(monthName, run.runId)
  }

  /** Send every employee their payslip for the run just processed. */
  const notifyPayslips = async (period: string, runId?: string) => {
    try {
      if (!companyId) return
      for (const emp of payrollData) {
        if (!emp.user_id) continue
        await apiJson('/api/notify/event', {
          method: 'POST',
          body: JSON.stringify({
            companyId,
            event: 'payroll.paid',
            dedupeKey: `payroll.paid:${runId || period}:${emp.id}`,
            userIds: [emp.user_id],
            subjectType: 'payslip',
            subjectId: emp.id,
            data: {
              employeeName: emp.users?.full_name || 'Employee',
              period,
              currency: 'UGX',
              gross: emp.gross,
              deductions: emp.nssf + emp.paye,
              net: emp.net,
            },
          }),
        })
      }
    } catch (err) {
      console.error('[payroll.paid] notify failed', err)
    }
  }

  const now = new Date()
  const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' })

  const departments = [...new Set(employees.map(emp => emp.department).filter(Boolean))]
  const filteredPayrollData = payrollData.filter((emp) => {
    const matchSearch = !searchQuery || emp.users?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchDept = !departmentFilter || emp.department === departmentFilter
    return matchSearch && matchDept
  })

  const exportPayroll = () => {
    const headers = ['employee_name', 'role', 'gross_salary', 'nssf', 'paye', 'net_pay']
    const rows = filteredPayrollData.map((emp) => [
      emp.users?.full_name || '',
      emp.company_roles?.name || '',
      emp.gross,
      emp.nssf,
      emp.paye,
      emp.net,
    ].map((value) => JSON.stringify(value ?? '')).join(','))

    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `payroll-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight mb-1">Payroll Management</h1>
          <p className="text-sm text-muted-foreground">Process salaries with automatic PAYE & NSSF calculations</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/app/hr/paye">
            <Button variant="outline" size="sm" className="text-muted-foreground">
              <Calculator className="w-4 h-4 mr-1.5" />
              PAYE Calculator
            </Button>
          </Link>
          <Button variant="outline" size="sm" className="text-muted-foreground" onClick={exportPayroll}>
            <Download className="w-4 h-4 mr-1.5" />
            Export
          </Button>
          <Button size="sm" onClick={processPayroll} disabled={processing || payrollData.length === 0}>
            <Landmark className="w-4 h-4 mr-1.5" />
            {processing ? 'Processing...' : 'Process Payroll'}
          </Button>
        </div>
      </div>

      {ecosystemMsg && (
        <Card className="mb-6 p-3 border-emerald-200 bg-emerald-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-100"><Landmark className="w-3.5 h-3.5 text-emerald-600" /></div>
            <p className="text-xs font-medium text-emerald-700">{ecosystemMsg}</p>
          </div>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Gross', value: formatUGX(totals.gross), icon: DollarSign, color: 'text-foreground', bg: 'bg-muted/50' },
          { label: 'NSSF (5%)', value: formatUGX(totals.nssf), icon: TrendingDown, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'PAYE Tax', value: formatUGX(totals.paye), icon: Banknote, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Total Net Pay', value: formatUGX(totals.net), icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
        ].map(stat => (
          <Card key={stat.label} className="p-4 border border-border/50 bg-card">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold text-foreground truncate">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Current Period */}
      <Card className="border border-primary/20 bg-primary/[0.04] p-5 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-100">
              <Clock className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">{monthName} Payroll</h3>
              <p className="text-xs text-muted-foreground">{employees.length} active employees &middot; Auto-calculated PAYE &amp; NSSF</p>
            </div>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-700 border border-blue-200">
            Current Period
          </span>
        </div>
      </Card>

      {/* Payroll Table */}
      <div className="mb-6">
        <DataTable
          data={filteredPayrollData}
          columns={payrollColumns}
          getRowId={(row: any) => row.id}
          loading={loading}
          density="compact"
          empty={{ title: 'No employees with salary data', description: 'Add employees and set their salaries to generate payroll.', icon: <Users className="h-5 w-5 text-muted-foreground" /> }}
          toolbar={<span className="text-[11px] text-muted-foreground">{filteredPayrollData.length} of {employees.length} employees</span>}
          mobileCard={(row: any) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <UserCell name={row.users?.full_name || 'Employee'} secondary={row.company_roles?.name || undefined} />
                <div className="mt-1.5"><StatusBadge status={row.payStatus} /></div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <MoneyCell value={row.netPay} />
                {row.netPay > 0.005 ? <button onClick={() => setPayEmployee(row)} className="text-[10px] font-medium px-2.5 py-1 rounded bg-success-soft text-success">Pay</button> : <span className="text-[10px] text-muted-foreground">Paid</span>}
              </div>
            </div>
          )}
        />
      </div>

      {/* Tax Bands Reference */}
      <Card className="border border-border/50 bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Uganda PAYE Tax Bands</h3>
          <Link href="/app/hr/paye" className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1">
            Open Calculator <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            {PAYE_BANDS.map((band, i) => (
              <div key={i} className="flex items-center justify-between py-1.5 border-b border-border/20 last:border-0">
                <span className="text-xs text-muted-foreground">
                  {formatUGX(band.lower)}, {band.upper === Infinity ? '∞' : formatUGX(band.upper)}
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  band.rate === 0 ? 'bg-emerald-50 text-emerald-600' :
                  band.rate <= 0.1 ? 'bg-blue-50 text-blue-600' :
                  band.rate <= 0.2 ? 'bg-amber-50 text-amber-600' :
                  band.rate <= 0.3 ? 'bg-orange-50 text-orange-600' :
                  'bg-red-50 text-red-600'
                }`}>
                  {(band.rate * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-xs text-foreground font-medium">NSSF Employee Contribution</p>
              <p className="text-xs text-muted-foreground mt-0.5">5% of gross salary deducted before PAYE calculation</p>
            </div>
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-xs text-foreground font-medium">Net Pay Formula</p>
              <p className="text-xs text-muted-foreground mt-0.5 font-mono">Net = Gross - NSSF - PAYE</p>
            </div>
          </div>
        </div>
      </Card>
      {payEmployee && companyId && (
        <PaymentModal
          open={!!payEmployee}
          onClose={() => setPayEmployee(null)}
          onSuccess={async (paymentId?: string, _method?: string, amountPaid?: number) => {
            if (companyId) {
              // Server-side settlement: books the Paid debit-note voucher against
              // this period's salary expense and sends the employee their debit
              // voucher by WhatsApp + email. Idempotent per payment id.
              await apiJson('/api/payroll/settle', {
                method: 'POST',
                body: JSON.stringify({
                  companyId,
                  employeeId: payEmployee.id,
                  paymentId,
                  amountPaid: amountPaid ?? payEmployee.net,
                }),
              })
            }
            setPayEmployee(null)
          }}
          companyId={companyId}
          userId={userId || undefined}
          direction="disbursement"
          module="payroll"
          moduleReferenceId={payEmployee.id}
          moduleReferenceType="company_employees"
          amount={payEmployee.netPay}
          amountEditable
          recipientPhone={payEmployee.users?.phone || undefined}
          title={`Pay Salary, ${payEmployee.users?.full_name || 'Employee'}`}
          description={`Net salary for ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`}
          metadata={{ employee: payEmployee.users?.full_name, gross: payEmployee.gross, nssf: payEmployee.nssf, paye: payEmployee.paye, net: payEmployee.net }}
        />
      )}
    </div>
  )
}
