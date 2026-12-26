/**
 * Payroll runs.
 *
 * A run turns each active employee's current salary structure into a payslip
 * (gross, NSSF, PAYE, net). Nothing is stored on the employee row as a static
 * figure, the structure is the source of truth, so a salary change flows into
 * the next run automatically.
 */

import { supabase } from '@/lib/supabase'
import { postEntry, type LedgerLine } from '@/lib/ledger'
import { nextDocumentNumber } from '@/lib/finance/numbering'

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
  const other = data.other_allowances && typeof data.other_allowances === 'object'
    ? Object.values(data.other_allowances as Record<string, number>).reduce((s, v) => s + Number(v || 0), 0)
    : 0
  return round(
    Number(data.basic_salary || 0) + Number(data.housing_allowance || 0) +
    Number(data.transport_allowance || 0) + Number(data.medical_allowance || 0) + other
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
    .select('id')
    .eq('company_id', companyId)
    .eq('status', 'active')

  const slips: any[] = []
  for (const emp of employees || []) {
    const gross = await grossFromStructure(companyId, emp.id)
    if (gross <= 0) continue
    const { nssf, paye, net } = calcPAYE(gross)
    const employerNssf = round(gross * NSSF_EMPLOYER_RATE)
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
      net_salary: net,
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

/** Approve a run: freeze it, post the payroll journal, and create an expense + debit note. */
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

  // Create an expense for the salary cost so it appears in the expense ledger
  // and can be settled through a debit note.
  try {
    const netSalary = Number(run.total_net || 0)
    if (netSalary > 0) {
      const expenseNumber = await nextDocumentNumber(run.company_id, 'expense')
      const { data: expense } = await supabase
        .from('expenses')
        .insert({
          company_id: run.company_id,
          expense_number: expenseNumber,
          expense_date: run.period_end,
          category: 'salaries',
          description: `Payroll ${run.period_start} to ${run.period_end}`,
          amount: netSalary,
          items: [{ name: 'Net salaries', quantity: 1, unit_price: netSalary, amount: netSalary }],
          payee_name: 'Payroll',
          status: 'approved',
          outstanding_amount: netSalary,
          paid_amount: 0,
          currency: 'UGX',
          created_by: userId,
          updated_by: userId,
          subtotal: netSalary,
          tax_amount: 0,
          tax_mode: 'exclusive',
          tax_rate: 0,
          others: [],
          others_total: 0,
          discount_type: 'none',
          discount_value: 0,
          discount_amount: 0,
          discount_code: null,
          notes: `Auto-generated from payroll run ${runId}`,
        })
        .select('id, expense_number')
        .single()

      if (expense) {
        // Create a debit note linked to the expense so the salary is debited
        // against available funds (Accounts Payable → Cash).
        const debitNumber = await nextDocumentNumber(run.company_id, 'debit_note')
        await supabase
          .from('debit_notes')
          .insert({
            company_id: run.company_id,
            receipt_number: debitNumber,
            debit_note_number: debitNumber,
            debit_date: run.period_end,
            amount: netSalary,
            reason: `Salary settlement for payroll ${run.period_start} to ${run.period_end}`,
            created_by: userId,
            status: 'approved',
            currency: 'UGX',
            payment_method: 'bank_transfer',
            balance_after: 0,
            expense_id: expense.id,
            vendor_id: null,
            payee_name: 'Payroll',
            payee_email: null,
            payee_phone: null,
            expense_number: expense.expense_number,
            metadata: { source: 'payroll_run', payroll_run_id: runId },
          })
      }
    }
  } catch (e) {
    // Best-effort: never block payroll approval if the expense/debit note fails.
    console.error('[payroll] expense/debit note creation failed', e)
  }

  return {}
}

/** Mark one payslip paid once its disbursement succeeds; post the cash movement. */
export async function markPayslipPaid(params: {
  recordId: string
  paymentId?: string
  userId: string
}): Promise<void> {
  const { data: rec } = await supabase.from('payroll_records').select('*').eq('id', params.recordId).single()
  if (!rec) return
  await supabase
    .from('payroll_records')
    .update({ status: 'paid', payment_id: params.paymentId || null, paid_at: new Date().toISOString() })
    .eq('id', params.recordId)

  await postEntry({
    companyId: rec.company_id,
    memo: `Salary paid (payslip ${rec.id.slice(0, 8)})`,
    sourceModule: 'payslip',
    sourceId: params.recordId,
    lines: [
      { account_code: '2400', debit: Number(rec.net_salary), memo: 'Clear net salary payable' },
      { account_code: '1000', credit: Number(rec.net_salary), memo: 'Cash disbursed' },
    ],
    createdBy: params.userId,
  })

  // Create an expense and debit note for the salary so it is booked against
  // available funds through the normal expense/payable ledger flow.
  try {
    const netSalary = Number(rec.net_salary || 0)
    if (netSalary > 0) {
      const expenseNumber = await nextDocumentNumber(rec.company_id, 'expense')
      const { data: expense } = await supabase
        .from('expenses')
        .insert({
          company_id: rec.company_id,
          expense_number: expenseNumber,
          expense_date: new Date().toISOString().slice(0, 10),
          category: 'salaries',
          description: `Salary paid for payslip ${rec.id.slice(0, 8)}`,
          amount: netSalary,
          items: [{ name: 'Net salary', quantity: 1, unit_price: netSalary, amount: netSalary }],
          payee_name: 'Payroll',
          status: 'approved',
          outstanding_amount: netSalary,
          paid_amount: 0,
          currency: 'UGX',
          created_by: params.userId,
          updated_by: params.userId,
          subtotal: netSalary,
          tax_amount: 0,
          tax_mode: 'exclusive',
          tax_rate: 0,
          others: [],
          others_total: 0,
          discount_type: 'none',
          discount_value: 0,
          discount_amount: 0,
          discount_code: null,
          notes: `Auto-generated from payslip ${rec.id}`,
        })
        .select('id, expense_number')
        .single()

      if (expense) {
        const debitNumber = await nextDocumentNumber(rec.company_id, 'debit_note')
        await supabase
          .from('debit_notes')
          .insert({
            company_id: rec.company_id,
            receipt_number: debitNumber,
            debit_note_number: debitNumber,
            debit_date: new Date().toISOString().slice(0, 10),
            amount: netSalary,
            reason: `Salary settlement for payslip ${rec.id.slice(0, 8)}`,
            created_by: params.userId,
            status: 'approved',
            currency: 'UGX',
            payment_method: 'bank_transfer',
            balance_after: 0,
            expense_id: expense.id,
            vendor_id: null,
            payee_name: 'Payroll',
            payee_email: null,
            payee_phone: null,
            expense_number: expense.expense_number,
            metadata: { source: 'payslip', payslip_id: rec.id },
          })
      }
    }
  } catch (e) {
    // Best-effort: never block salary payment if the expense/debit note fails.
    console.error('[payroll] expense/debit note creation failed', e)
  }
}

/** Mark the current period's payslip for an employee as paid. */
export async function markPayslipPaidByEmployee(params: {
  companyId: string
  employeeId: string
  paymentId?: string
  userId: string
}): Promise<void> {
  const { data: rec } = await supabase
    .from('payroll_records')
    .select('id')
    .eq('company_id', params.companyId)
    .eq('employee_id', params.employeeId)
    .eq('status', 'draft')
    .order('payroll_period_start', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (!rec) return
  await markPayslipPaid({ recordId: rec.id, paymentId: params.paymentId, userId: params.userId })
}

function round(n: number): number {
  return Math.round(n * 100) / 100
}
