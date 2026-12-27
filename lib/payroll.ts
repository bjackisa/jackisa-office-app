/**
 * Payroll runs (client-safe).
 *
 * A run turns each active employee's current salary structure into a payslip
 * (gross, NSSF, PAYE, net). Nothing is stored on the employee row as a static
 * figure, the structure is the source of truth, so a salary change flows into
 * the next run automatically.
 *
 * Salary expenses, debit-note vouchers and employee notifications live in
 * `lib/payroll-server.ts`, which uses the service-role client and the licence
 * hub. Keeping them out of this module means the payroll page can still import
 * the pure calculation and run helpers without pulling server code into the
 * browser bundle.
 */

import { supabase } from '@/lib/supabase'
import { postEntry, type LedgerLine } from '@/lib/ledger'

export const NSSF_EMPLOYEE_RATE = 0.05
export const NSSF_EMPLOYER_RATE = 0.10

const PAYE_BANDS = [
  { lower: 0, upper: 235_000, rate: 0 },
  { lower: 235_000, upper: 335_000, rate: 0.1 },
  { lower: 335_000, upper: 410_000, rate: 0.2 },
  { lower: 410_000, upper: 10_000_000, rate: 0.3 },
  { lower: 10_000_000, upper: Infinity, rate: 0.4 },
]

export function calcPAYE(gross: number, overrides?: { nssf?: number; paye?: number }) {
  const nssf = overrides?.nssf ?? round(gross * NSSF_EMPLOYEE_RATE)
  const taxable = gross - nssf
  let remaining = taxable
  let paye = overrides?.paye ?? (() => {
    let total = 0
    for (const band of PAYE_BANDS) {
      if (remaining <= 0) break
      const width = band.upper === Infinity ? remaining : band.upper - band.lower
      const amt = Math.min(remaining, width)
      total += amt * band.rate
      remaining -= amt
    }
    return round(total)
  })()
  paye = round(paye)
  return { nssf, paye, net: round(gross - nssf - paye) }
}

export interface PayslipInput {
  employeeId: string
  gross: number
}

function sumAllowances(value: unknown): number {
  if (!value || typeof value !== 'object') return 0
  return Object.values(value as Record<string, number>).reduce((s, v) => s + Number(v || 0), 0)
}

/** Resolve an employee's gross pay from their current salary structure. */
export async function grossFromStructure(companyId: string, employeeId: string): Promise<number> {
  const { data } = await supabase
    .from('salary_structures')
    .select('basic_salary, housing_allowance, transport_allowance, medical_allowance, other_allowances')
    .eq('company_id', companyId)
    .eq('employee_id', employeeId)
    .eq('is_current', true)
    .maybeSingle()
  if (!data) return 0
  const row = data as any
  return round(
    Number(row.basic_salary || 0) + Number(row.housing_allowance || 0) +
    Number(row.transport_allowance || 0) + Number(row.medical_allowance || 0) + sumAllowances(row.other_allowances)
  )
}

/**
 * Create (or reuse) a draft payroll run for a period and generate payslips.
 * Idempotent per (company, period): re-running replaces the draft's payslips.
 */
export async function createPayrollRun(params: {
  companyId: string
  periodStart: string
  periodEnd: string
  userId: string
}): Promise<{ runId?: string; count: number; error?: string }> {
  const { companyId, periodStart, periodEnd, userId } = params

  const { data: employees } = await supabase
    .from('company_employees')
    .select('id, salary, nssf_exempt, paye_exempt')
    .eq('company_id', companyId)
    .eq('status', 'active')

  const periodMonth = Number(periodStart.slice(5, 7))
  const periodYear = Number(periodStart.slice(0, 4))

  const slips: any[] = []
  for (const emp of employees || []) {
    // Salary structure is the source of truth; fall back to the legacy salary
    // column, and honour the employee's NSSF/PAYE exemptions so the payslip
    // matches what the payroll page shows and what the salary expense books.
    let gross = await grossFromStructure(companyId, emp.id)
    if (gross <= 0) gross = Number((emp as any).salary || 0)
    if (gross <= 0) continue
    const { nssf, paye, net } = calcPAYE(gross, {
      nssf: (emp as any).nssf_exempt ? 0 : undefined,
      paye: (emp as any).paye_exempt ? 0 : undefined,
    })
    const employerNssf = round(gross * NSSF_EMPLOYER_RATE)

    // If this period already has a salary expense, its amount is the salary that
    // was evaluated when the period started; a later structure change only
    // applies to the next period.
    const { data: existingSalaryExpense } = await supabase
      .from('expenses')
      .select('amount')
      .eq('company_id', companyId)
      .eq('category', 'salaries')
      .eq('payroll_employee_id', emp.id)
      .eq('payroll_period_start', periodStart)
      .maybeSingle()
    const evaluatedNet = existingSalaryExpense ? Number((existingSalaryExpense as any).amount || net) : net

    // Settle this month's point balance: a negative value raises an invoice the
    // employee owes, a positive value an expense the company owes; the balance
    // resets to 30. The amount is added to / deducted from this payslip.
    let pointsAdjustment = 0
    const { data: settled } = await supabase.rpc('settle_point_balance', {
      p_company_id: companyId,
      p_employee_id: emp.id,
      p_period_month: periodMonth,
      p_period_year: periodYear,
      p_user_id: userId,
    })
    if (settled && settled[0]) pointsAdjustment = round(Number(settled[0].settlement_amount_ugx || 0))

    slips.push({
      company_id: companyId,
      employee_id: emp.id,
      payroll_period_start: periodStart,
      payroll_period_end: periodEnd,
      gross_salary: gross,
      nssf_contribution: nssf,
      employer_nssf_contribution: employerNssf,
      taxable_amount: round(gross - nssf),
      paye_tax: paye,
      // A negative points value reduces the salary expense; a positive value is
      // booked as a separate point expense at settlement, so it is not added to
      // the salary expense here (the payslip's net pay still reflects it).
      net_salary: Math.max(round(evaluatedNet + Math.min(pointsAdjustment, 0)), 0),
      points_adjustment_ugx: pointsAdjustment,
      status: 'draft',
      currency: 'UGX',
    })
  }

  if (slips.length === 0) return { count: 0, error: 'No employees with a salary structure for this period' }

  const totals = slips.reduce(
    (acc, s) => ({
      gross: acc.gross + s.gross_salary,
      nssf: acc.nssf + s.nssf_contribution,
      employerNssf: acc.employerNssf + s.employer_nssf_contribution,
      paye: acc.paye + s.paye_tax,
      net: acc.net + s.net_salary,
    }),
    { gross: 0, nssf: 0, employerNssf: 0, paye: 0, net: 0 }
  )

  const { data: run, error: runErr } = await supabase
    .from('payroll_runs')
    .upsert(
      {
        company_id: companyId,
        period_start: periodStart,
        period_end: periodEnd,
        status: 'draft',
        employee_count: slips.length,
        total_gross: round(totals.gross),
        total_nssf: round(totals.nssf),
        total_employer_nssf: round(totals.employerNssf),
        total_paye: round(totals.paye),
        total_net: round(totals.net),
        created_by: userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'company_id,period_start,period_end' }
    )
    .select('id')
    .single()

  if (runErr || !run) return { count: 0, error: runErr?.message || 'Could not create the payroll run' }

  await supabase.from('payroll_records').delete().eq('payroll_run_id', run.id)
  const withRun = slips.map((s) => ({ ...s, payroll_run_id: run.id }))
  const { error: slipErr } = await supabase.from('payroll_records').insert(withRun)
  if (slipErr) return { count: 0, error: slipErr.message }

  return { runId: run.id, count: slips.length }
}

/**
 * Approve a run: freeze it and post the payroll journal (the liability accrual).
 * The per-payslip salary expense is created by the monthly cron, and the
 * debit-note voucher is created when the salary is actually paid, for the amount
 * paid. Approval therefore never books a payment that has not happened.
 */
export async function approvePayrollRun(runId: string, userId: string): Promise<{ error?: string }> {
  const { data: run } = await supabase.from('payroll_runs').select('*').eq('id', runId).single()
  if (!run) return { error: 'Payroll run not found' }

  const { error } = await supabase
    .from('payroll_runs')
    .update({ status: 'approved', approved_by: userId, approved_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', runId)
  if (error) return { error: error.message }

  const employerNssf = Number(run.total_employer_nssf || 0)
  const lines: LedgerLine[] = [
    { account_code: '6000', debit: Number(run.total_gross), memo: 'Gross salaries' },
    { account_code: '6400', debit: employerNssf, memo: 'Employer NSSF (10%)' },
    { account_code: '2200', credit: Number(run.total_paye), memo: 'PAYE payable to URA' },
    { account_code: '2300', credit: Number(run.total_nssf) + employerNssf, memo: 'NSSF payable (employee + employer)' },
    { account_code: '2400', credit: Number(run.total_net), memo: 'Net salaries payable' },
  ].filter((l) => (l.debit || 0) !== 0 || (l.credit || 0) !== 0) as LedgerLine[]

  await postEntry({
    companyId: run.company_id,
    entryDate: run.period_end,
    memo: `Payroll ${run.period_start} to ${run.period_end}`,
    sourceModule: 'payroll_run',
    sourceId: runId,
    lines,
    createdBy: userId,
  })

  return {}
}

export function round(n: number): number {
  return Math.round(n * 100) / 100
}
