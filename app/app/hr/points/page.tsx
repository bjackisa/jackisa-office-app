'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { apiJson } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Award,
  Plus,
  TrendingUp,
  ArrowUpCircle,
  ArrowDownCircle,
  Star,
  Target,
  Download,
  AlertTriangle,
} from 'lucide-react'
import { buildTerminationReferenceNumber, openTerminationLetterWindow } from '@/lib/hr-termination-letter'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { StatusBadge } from '@/components/product/status-badge'
import { DateCell, MoneyCell, UserCell } from '@/components/product/cells'
import { FormDialog, FormGrid } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function HRPointsPage() {
  const [transactions, setTransactions] = useState<any[]>([])
  const [balances, setBalances] = useState<any[]>([])
  const [rules, setRules] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'balances' | 'transactions' | 'rules'>('balances')
  const [showAwardForm, setShowAwardForm] = useState(false)
  const [showRuleForm, setShowRuleForm] = useState(false)
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [employees, setEmployees] = useState<any[]>([])
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [letterLoadingEmployeeId, setLetterLoadingEmployeeId] = useState<string | null>(null)

  const [awardForm, setAwardForm] = useState({
    employeeId: '',
    ruleId: '',
    refillPoints: '',
    considerMonetaryValue: 'no' as 'yes' | 'no',
    reason: '',
  })

  const [ruleForm, setRuleForm] = useState({
    category: '',
    indicator: '',
    actionType: 'gain' as 'gain' | 'loss',
    pointValue: '',
    description: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const context = await getSessionContext()
      if (!context?.companyId) return
      setCompanyId(context.companyId)

      const [txRes, balRes, rulesRes, empsRes] = await Promise.all([
        supabase
          .from('point_transactions')
          .select('*, company_employees(users(full_name)), point_rules(indicator)')
          .eq('company_id', context.companyId)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('point_balances')
          .select('*, company_employees(users(full_name))')
          .eq('company_id', context.companyId)
          .order('period_year', { ascending: false })
          .order('period_month', { ascending: false })
          .limit(100),
        supabase
          .from('point_rules')
          .select('*')
          .eq('company_id', context.companyId)
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase.from('company_employees').select('id, user_id, employee_id_number, department, position, joined_at, termination_date, users(full_name, email, phone), status').eq('company_id', context.companyId),
      ])

      setTransactions(txRes.data || [])
      setBalances(balRes.data || [])
      setRules(rulesRes.data || [])
      setEmployees(empsRes.data || [])
    } catch (error) {
      console.error('Failed to load points data:', error)
    } finally {
      setLoading(false)
    }
  }

  const selectedRule = useMemo(() => rules.find((r: any) => r.id === awardForm.ruleId), [rules, awardForm.ruleId])
  const isAccountRefillRule = selectedRule?.category === 'Account Refill' && selectedRule?.indicator === 'Points Redemption'
  const isMeritRule = selectedRule?.category === 'Merit' && selectedRule?.indicator === 'Merit Points'
  // Both rules take the number of points at entry time instead of a fixed value.
  const isDynamicRule = isAccountRefillRule || isMeritRule

  const calculateAccountRefillCost = (points: number) => {
    const firstTierPoints = Math.min(points, 50)
    const secondTierPoints = Math.max(points - 50, 0)
    return firstTierPoints * 1000 + secondTierPoints * 5000
  }

  const refillPointsValue = Number(awardForm.refillPoints || 0)
  const accountRefillCost = isAccountRefillRule && awardForm.considerMonetaryValue === 'yes'
    ? calculateAccountRefillCost(refillPointsValue)
    : 0
  const meritValue = isMeritRule ? calculateAccountRefillCost(refillPointsValue) : 0

  const visibleBalances = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()

    const latestByEmployee = new Map<string, any>()
    for (const balance of balances) {
      if (!latestByEmployee.has(balance.employee_id)) {
        latestByEmployee.set(balance.employee_id, balance)
      }
    }

    return employees
      .map((employee: any) => {
        const existing = latestByEmployee.get(employee.id)
        if (existing) {
          const closingBalance = Number(existing.closing_balance ?? 30)
          const monetizablePoints = Math.max(0, Math.min(100, closingBalance) - 30)
          return {
            ...existing,
            company_employees: existing.company_employees || employee,
            period_month: existing.period_month ?? currentMonth,
            period_year: existing.period_year ?? currentYear,
            redeemable_points: existing.redeemable_points ?? monetizablePoints,
            redeemable_amount_ugx: existing.redeemable_amount_ugx ?? monetizablePoints * 1000,
          }
        }

        return {
          id: `virtual-${employee.id}`,
          employee_id: employee.id,
          company_id: companyId,
          company_employees: employee,
          period_month: currentMonth,
          period_year: currentYear,
          opening_balance: 30,
          points_gained: 0,
          points_lost: 0,
          closing_balance: 30,
          redeemable_points: 0,
          redeemable_amount_ugx: 0,
          is_termination_flagged: employee.status === 'terminated',
        }
      })
      .sort((a, b) => (a.company_employees?.users?.full_name || '').localeCompare(b.company_employees?.users?.full_name || ''))
  }, [balances, companyId, employees])

  const employeeStatusById = useMemo(() => {
    const map = new Map<string, string>()
    for (const employee of employees) {
      map.set(employee.id, employee.status)
    }
    return map
  }, [employees])

  const activeTrackedEmployeeIds = useMemo(() => {
    const activeFromEmployees = new Set(
      employees
        .filter((employee: any) => employee.status === 'active')
        .map((employee: any) => employee.id)
    )

    const activeFromBalances = new Set(
      visibleBalances
        .filter((balance: any) => (employeeStatusById.get(balance.employee_id) || 'active') === 'active')
        .map((balance: any) => balance.employee_id)
    )

    return new Set([...activeFromEmployees, ...activeFromBalances])
  }, [employees, visibleBalances, employeeStatusById])

  const employeesTrackedCount = activeTrackedEmployeeIds.size

  const awardableEmployees = useMemo(
    () => employees.filter((employee: any) => ['active', 'suspended'].includes(employee.status)),
    [employees]
  )

  const handleRecordPoints = async () => {
    if (!awardForm.employeeId || !awardForm.ruleId || !companyId) {
      setMessage({ type: 'error', text: 'Please select an employee and a point rule.' })
      return
    }

    if (isDynamicRule && (!Number.isFinite(refillPointsValue) || refillPointsValue <= 0 || refillPointsValue > 100)) {
      setMessage({ type: 'error', text: 'Please enter more than 0 and no more than 100 points.' })
      return
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.user?.id) return

      const { error } = await supabase.rpc('record_point_event', {
        p_company_id: companyId,
        p_employee_id: awardForm.employeeId,
        p_rule_id: awardForm.ruleId,
        p_reason: awardForm.reason || null,
        p_recorded_by: session.user.id,
        p_recorded_date: new Date().toISOString().slice(0, 10),
        p_points_override: isDynamicRule ? refillPointsValue : null,
        p_consider_monetary_value: isAccountRefillRule && awardForm.considerMonetaryValue === 'yes',
      })

      if (error) throw error

      // Notify the employee automatically, no manual "send" step. Recipients
      // and the PDF are resolved server-side from the employee's user record.
      void notifyPointsEvent()

      setMessage({
        type: 'success',
        text: `Point event applied using "${selectedRule?.indicator || 'rule'}". Balances and monetization were recalculated automatically.`,
      })
      setAwardForm({ employeeId: '', ruleId: '', refillPoints: '', considerMonetaryValue: 'no', reason: '' })
      setShowAwardForm(false)
      loadData()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to record points.' })
    }
  }

  /**
   * Raise the HR points notification for the entry just recorded. Runs in the
   * background so a slow notification never blocks the form; failures are
   * logged, never shown as a save error.
   */
  const notifyPointsEvent = async () => {
    try {
      if (!companyId) return
      const employee = employees.find((e: any) => e.id === awardForm.employeeId)
      const userId = employee?.user_id as string | undefined
      const actionType = selectedRule?.action_type === 'loss' ? 'loss' : 'gain'
      const points = isDynamicRule
        ? refillPointsValue
        : Math.abs(Number(selectedRule?.point_value || 0))
      if (!points) return

      // Best-effort current balance for the message/PDF.
      const { data: bal } = await supabase
        .from('point_balances')
        .select('closing_balance')
        .eq('company_id', companyId)
        .eq('employee_id', awardForm.employeeId)
        .order('period_year', { ascending: false })
        .order('period_month', { ascending: false })
        .limit(1)
        .maybeSingle()
      const balance = Number(bal?.closing_balance ?? 0)

      await apiJson('/api/notify/event', {
        method: 'POST',
        body: JSON.stringify({
          companyId,
          event: 'hr.points',
          dedupeKey: `hr.points:${companyId}:${awardForm.employeeId}:${Date.now()}`,
          userIds: userId ? [userId] : [],
          subjectType: 'employee',
          subjectId: awardForm.employeeId,
          data: {
            employeeName: employee?.users?.full_name || 'Employee',
            actionType,
            points,
            gained: actionType === 'gain' ? points : 0,
            lost: actionType === 'loss' ? points : 0,
            balance,
            reason: awardForm.reason || selectedRule?.indicator || '',
            date: new Date().toISOString().slice(0, 10),
          },
        }),
      })
    } catch (err) {
      console.error('[hr.points] notify failed', err)
    }
  }

  const handleCreateRule = async () => {
    if (!companyId || !ruleForm.category || !ruleForm.indicator || !ruleForm.pointValue) {
      setMessage({ type: 'error', text: 'Category, indicator, and point value are required.' })
      return
    }

    try {
      const { error } = await supabase.from('point_rules').insert({
        company_id: companyId,
        category: ruleForm.category,
        indicator: ruleForm.indicator,
        action_type: ruleForm.actionType,
        point_value: Number(ruleForm.pointValue),
        description: ruleForm.description || null,
        is_active: true,
      })

      if (error) throw error

      setMessage({ type: 'success', text: 'Point rule created successfully.' })
      setRuleForm({ category: '', indicator: '', actionType: 'gain', pointValue: '', description: '' })
      setShowRuleForm(false)
      await loadData()
      setActiveTab('rules')
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to create point rule.' })
    }
  }

  const viewTerminationLetter = async (employeeId: string) => {
    if (!companyId) return

    const previewWindow = window.open('', '_blank')
    if (!previewWindow) {
      setMessage({ type: 'error', text: 'Please allow pop-ups to view and print the termination letter.' })
      return
    }

    previewWindow.document.write('<p style="font-family:sans-serif;padding:16px;">Preparing termination letter…</p>')

    try {
      setLetterLoadingEmployeeId(employeeId)

      const employee = employees.find((item: any) => item.id === employeeId)
      const [{ data: companyData }, { data: txData }, { data: savedLetter }] = await Promise.all([
        supabase.from('companies').select('name, email, phone, address, city, country').eq('id', companyId).single(),
        supabase
          .from('point_transactions')
          .select('recorded_date, points, reason, point_rules(indicator, category)')
          .eq('company_id', companyId)
          .eq('employee_id', employeeId)
          .eq('action_type', 'loss')
          .order('recorded_date', { ascending: false })
          .limit(8),
        supabase
          .from('hr_termination_letters')
          .select('reason, generated_at')
          .eq('company_id', companyId)
          .eq('employee_id', employeeId)
          .order('generated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

      const reasons = (txData || []).map((tx: any) => ({
        date: tx.recorded_date,
        title: tx.point_rules?.indicator || tx.reason || 'Point deduction',
        detail: tx.reason || tx.point_rules?.category || null,
        points: tx.points,
      }))

      if (reasons.length === 0 && savedLetter?.reason) {
        reasons.push({
          date: savedLetter.generated_at,
          title: 'Recorded termination reason',
          detail: savedLetter.reason,
          points: null,
        })
      }

      const today = new Date().toISOString().slice(0, 10)
      openTerminationLetterWindow({
        companyName: companyData?.name || 'Company',
        companyEmail: companyData?.email || null,
        companyPhone: companyData?.phone || null,
        companyAddress: companyData?.address || null,
        companyCityCountry: [companyData?.city, companyData?.country].filter(Boolean).join(', ') || null,
        employeeName: employee?.users?.full_name || 'Employee',
        employeeId: employee?.employee_id_number || employeeId,
        employeePosition: employee?.position || null,
        employeeDepartment: employee?.department || null,
        dateIssued: today,
        dateOfTermination: employee?.termination_date || today,
        referenceNumber: buildTerminationReferenceNumber({ companyName: companyData?.name || 'Company', joinedAt: employee?.joined_at, uniqueSeed: employee?.id || employeeId }),
        finalPayDate: today,
        hrContactName: 'HR Department',
        hrContactEmail: companyData?.email || null,
        signatoryName: 'HR Manager',
        signatoryTitle: 'Human Resources',
        reasons,
      }, previewWindow)
    } catch (error: any) {
      previewWindow.close()
      setMessage({ type: 'error', text: error.message || 'Failed to prepare termination letter.' })
    } finally {
      setLetterLoadingEmployeeId(null)
    }
  }

  const exportPoints = () => {
    const headers = ['employee_name', 'action_type', 'points', 'rule_or_reason', 'recorded_date']
    const rows = transactions.map((t: any) =>
      [
        t.company_employees?.users?.full_name || '',
        t.action_type,
        t.points,
        t.point_rules?.indicator || t.reason || '',
        t.recorded_date,
      ]
        .map((value) => JSON.stringify(value ?? ''))
        .join(',')
    )

    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `hr-points-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const totalGains = transactions.filter((t) => t.action_type === 'gain').reduce((s, t) => s + (t.points || 0), 0)
  const totalLosses = transactions.filter((t) => t.action_type === 'loss').reduce((s, t) => s + (t.points || 0), 0)
  const flaggedTerminationIds = useMemo(() => {
    const flaggedByEmployeeStatus = new Set(
      employees
        .filter((employee: any) => employee.status === 'terminated')
        .map((employee: any) => employee.id)
    )

    const flaggedByPoints = new Set(
      visibleBalances
        .filter((balance: any) => balance.is_termination_flagged || Number(balance.closing_balance) <= 0)
        .map((balance: any) => balance.employee_id)
    )

    return new Set([...flaggedByEmployeeStatus, ...flaggedByPoints])
  }, [employees, visibleBalances])

  const flaggedTerminations = flaggedTerminationIds.size

  const tabs = [
    { key: 'balances', label: 'Balances', icon: Target },
    { key: 'transactions', label: 'Transactions', icon: TrendingUp },
    { key: 'rules', label: 'Point Rules', icon: Star },
  ] as const

  const balanceColumns: DataTableColumn<any>[] = [
    { key: 'employee', header: 'Employee', cell: (b) => <UserCell name={b.company_employees?.users?.full_name || '-'} /> },
    { key: 'period', header: 'Period', cell: (b) => <span className="text-[12px] text-muted-foreground">{b.period_month}/{b.period_year}</span> },
    { key: 'closing', header: 'Closing points', align: 'right', cell: (b) => <span className={`font-mono text-[12px] font-semibold tabular-nums ${employeeStatusById.get(b.employee_id) === 'terminated' ? 'text-danger' : 'text-foreground'}`}>{b.closing_balance}</span> },
    { key: 'redeemable', header: 'Redeemable (pts)', align: 'right', cell: (b) => <span className="font-mono text-[12px] tabular-nums text-info">{b.redeemable_points ?? b.closing_balance}</span> },
    { key: 'monetary', header: 'Monetary value', align: 'right', cell: (b) => <MoneyCell value={Number(b.redeemable_amount_ugx || 0)} currency="UGX" tone={Number(b.redeemable_amount_ugx || 0) < 0 ? 'negative' : 'positive'} /> },
    {
      key: 'status',
      header: 'Status',
      cell: (b) => {
        const status = employeeStatusById.get(b.employee_id) || 'active'
        if (status === 'terminated') {
          return (
            <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] text-danger hover:bg-danger-soft" onClick={() => viewTerminationLetter(b.employee_id)} disabled={letterLoadingEmployeeId === b.employee_id}>
              <AlertTriangle className="mr-1 h-3 w-3" />
              {letterLoadingEmployeeId === b.employee_id ? 'Preparing...' : 'Terminated'}
            </Button>
          )
        }
        if (status === 'suspended') return <StatusBadge status="suspended" />
        if (status === 'pending_invitation') return <StatusBadge status="pending" label="Pending" />
        return <StatusBadge status="active" />
      },
    },
  ]

  const transactionColumns: DataTableColumn<any>[] = [
    { key: 'employee', header: 'Employee', cell: (t) => <UserCell name={t.company_employees?.users?.full_name || '-'} /> },
    { key: 'type', header: 'Type', cell: (t) => <span className="text-[12px]">{t.action_type === 'gain' ? 'Gain' : 'Loss'}</span> },
    { key: 'points', header: 'Points', align: 'right', cell: (t) => <span className={`font-mono text-[12px] font-semibold tabular-nums ${t.action_type === 'gain' ? 'text-success' : 'text-danger'}`}>{t.action_type === 'gain' ? '+' : '-'}{t.points}</span> },
    { key: 'rule', header: 'Rule / Reason', cell: (t) => <span className="text-[12px] text-muted-foreground">{t.point_rules?.indicator || t.reason || '-'}</span> },
    { key: 'date', header: 'Date', cell: (t) => <DateCell value={t.recorded_date} /> },
  ]

  const ruleColumns: DataTableColumn<any>[] = [
    { key: 'category', header: 'Category', cell: (r) => <span className="text-[12px] text-muted-foreground">{r.category}</span> },
    { key: 'indicator', header: 'Indicator', cell: (r) => <span className="font-medium text-foreground">{r.indicator}</span> },
    { key: 'type', header: 'Type', cell: (r) => <span className="text-[12px]">{r.action_type === 'gain' ? 'Gain' : 'Loss'}</span> },
    { key: 'points', header: 'Points', align: 'right', cell: (r) => <span className={`font-mono text-[12px] font-semibold tabular-nums ${r.action_type === 'gain' ? 'text-success' : 'text-danger'}`}>{r.action_type === 'gain' ? '+' : '-'}{(r.category === 'Account Refill' && r.indicator === 'Points Redemption') || (r.category === 'Merit' && r.indicator === 'Merit Points') ? 'Dynamic' : r.point_value}</span> },
  ]


  return (
    <div className="mx-auto max-w-[1400px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="HR"
        title="HR Points"
        meta={<><span>{employeesTrackedCount} employees tracked</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{rules.length} active rules</span></>}
        actions={
          <>
            <Button variant="outline" size="sm" className="h-9" onClick={exportPoints}>
              <Download className="mr-1.5 h-4 w-4" />
              Export
            </Button>
            <Button size="sm" className="h-9" onClick={() => setShowAwardForm(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Record points
            </Button>
          </>
        }
      />

      {message && (
        <div
          className={`mb-6 px-4 py-3 rounded-lg text-sm font-medium ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-red-50 text-red-600 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'Employees Tracked', value: employeesTrackedCount, icon: Target, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Total Gains', value: `+${totalGains.toFixed(1)}`, icon: ArrowUpCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Total Losses', value: `-${totalLosses.toFixed(1)}`, icon: ArrowDownCircle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Active Rules', value: rules.length, icon: Star, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Termination Flags', value: flaggedTerminations, icon: AlertTriangle, color: 'text-rose-700', bg: 'bg-rose-50' },
        ].map((stat) => (
          <Card key={stat.label} className="p-4 border border-border/50 bg-card">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <FormDialog
        open={showAwardForm}
        onOpenChange={setShowAwardForm}
        title="Record points"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowAwardForm(false)}>Cancel</Button>
            <Button onClick={handleRecordPoints}><Award className="mr-1.5 h-4 w-4" />Apply rule</Button>
          </>
        }
      >
        <FormGrid columns={2}>
          <Field label="Employee">
            <select className="form-select" value={awardForm.employeeId} onChange={(e) => setAwardForm({ ...awardForm, employeeId: e.target.value })}>
              <option value="">Select employee</option>
              {awardableEmployees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.users?.full_name || 'Unnamed'}</option>)}
            </select>
          </Field>
          <Field label="Rule">
            <select className="form-select" value={awardForm.ruleId} onChange={(e) => setAwardForm({ ...awardForm, ruleId: e.target.value })}>
              <option value="">Select rule</option>
              {rules.map((r: any) => (
                <option key={r.id} value={r.id}>
                  {r.category} - {r.indicator} ({r.action_type === 'gain' ? '+' : '-'}{(r.category === 'Account Refill' && r.indicator === 'Points Redemption') || (r.category === 'Merit' && r.indicator === 'Merit Points') ? 'Dynamic' : r.point_value})
                </option>
              ))}
            </select>
          </Field>
          {isDynamicRule && (
            <>
              <Field label="Number of points">
                <Input type="number" min="0.01" max="100" step="0.01" placeholder="Points to add (max 100)" value={awardForm.refillPoints} onChange={(e) => setAwardForm({ ...awardForm, refillPoints: e.target.value })} />
              </Field>
              {isAccountRefillRule && (
                <Field label="Consider monetary value">
                  <select className="form-select" value={awardForm.considerMonetaryValue} onChange={(e) => setAwardForm({ ...awardForm, considerMonetaryValue: e.target.value as 'yes' | 'no' })}>
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </select>
                </Field>
              )}
              {isAccountRefillRule && awardForm.considerMonetaryValue === 'yes' && refillPointsValue > 0 && (
                <div className="rounded-lg border border-info/20 bg-info-soft px-3 py-2 text-xs text-info sm:col-span-2">
                  <p className="font-semibold">Monetary adjustment: -UGX {accountRefillCost.toLocaleString()}</p>
                </div>
              )}
              {isMeritRule && refillPointsValue > 0 && (
                <div className="rounded-lg border border-success/20 bg-success-soft px-3 py-2 text-xs text-success sm:col-span-2">
                  <p className="font-semibold">Monetary value: +UGX {meritValue.toLocaleString()}</p>
                </div>
              )}
            </>
          )}
          <Field label="Reason" className="sm:col-span-2">
            <Input placeholder="Optional note" value={awardForm.reason} onChange={(e) => setAwardForm({ ...awardForm, reason: e.target.value })} />
          </Field>
        </FormGrid>
      </FormDialog>

      <FormDialog
        open={showRuleForm}
        onOpenChange={setShowRuleForm}
        title="Create point rule"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowRuleForm(false)}>Cancel</Button>
            <Button onClick={handleCreateRule}><Plus className="mr-1.5 h-4 w-4" />Save rule</Button>
          </>
        }
      >
        <FormGrid columns={2}>
          <Field label="Category">
            <Input placeholder="Category" value={ruleForm.category} onChange={(e) => setRuleForm({ ...ruleForm, category: e.target.value })} />
          </Field>
          <Field label="Indicator">
            <Input placeholder="Indicator" value={ruleForm.indicator} onChange={(e) => setRuleForm({ ...ruleForm, indicator: e.target.value })} />
          </Field>
          <Field label="Type">
            <select className="form-select" value={ruleForm.actionType} onChange={(e) => setRuleForm({ ...ruleForm, actionType: e.target.value as 'gain' | 'loss' })}>
              <option value="gain">Point gain (+)</option>
              <option value="loss">Point loss (-)</option>
            </select>
          </Field>
          <Field label="Point value">
            <Input type="number" placeholder="Point value" value={ruleForm.pointValue} onChange={(e) => setRuleForm({ ...ruleForm, pointValue: e.target.value })} />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Input placeholder="Optional description" value={ruleForm.description} onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })} />
          </Field>
        </FormGrid>
      </FormDialog>

      <div className="flex items-center gap-1 mb-4 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.key ? 'border-blue-600 text-blue-600' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'balances' && (
        <DataTable
          data={visibleBalances}
          columns={balanceColumns}
          getRowId={(b: any) => b.id}
          loading={loading}
          density="compact"
          empty={{ title: 'No point balances yet', icon: <Target className="h-5 w-5 text-muted-foreground" /> }}
          mobileCard={(b: any) => (
            <div className="flex items-start justify-between gap-3">
              <UserCell name={b.company_employees?.users?.full_name || '-'} secondary={`${b.period_month}/${b.period_year}`} />
              <span className="font-mono text-[12px] font-semibold tabular-nums">{b.closing_balance}</span>
            </div>
          )}
        />
      )}

      {activeTab === 'transactions' && (
        <DataTable
          data={transactions}
          columns={transactionColumns}
          getRowId={(t: any) => t.id}
          loading={loading}
          density="compact"
          empty={{ title: 'No transactions yet', icon: <TrendingUp className="h-5 w-5 text-muted-foreground" /> }}
          mobileCard={(t: any) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <UserCell name={t.company_employees?.users?.full_name || '-'} secondary={t.point_rules?.indicator || t.reason || '-'} />
              </div>
              <span className={`font-mono text-[12px] font-semibold tabular-nums ${t.action_type === 'gain' ? 'text-success' : 'text-danger'}`}>{t.action_type === 'gain' ? '+' : '-'}{t.points}</span>
            </div>
          )}
        />
      )}

      {activeTab === 'rules' && (
        <DataTable
          data={rules}
          columns={ruleColumns}
          getRowId={(r: any) => r.id}
          loading={loading}
          density="compact"
          empty={{ title: 'No point rules configured', icon: <Star className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setShowRuleForm(true)}>Add rule</Button> }}
          toolbar={
            <div className="flex items-center justify-end">
              <Button size="sm" variant="outline" onClick={() => setShowRuleForm(true)}>
                <Plus className="mr-1.5 h-4 w-4" />Add rule
              </Button>
            </div>
          }
          mobileCard={(r: any) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{r.indicator}</p>
                <p className="text-[11px] text-muted-foreground">{r.category} · {r.action_type === 'gain' ? 'Gain' : 'Loss'}</p>
              </div>
              <span className={`font-mono text-[12px] font-semibold tabular-nums ${r.action_type === 'gain' ? 'text-success' : 'text-danger'}`}>{r.action_type === 'gain' ? '+' : '-'}{(r.category === 'Account Refill' && r.indicator === 'Points Redemption') || (r.category === 'Merit' && r.indicator === 'Merit Points') ? 'Dynamic' : r.point_value}</span>
            </div>
          )}
        />
      )}

    </div>
  )
}
