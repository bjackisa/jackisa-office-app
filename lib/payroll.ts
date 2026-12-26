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
import { notifyEvent } from '@/lib/notify/events'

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

/** Approve a run: freeze it and post the payroll journal. The per-payslip
 * expense document and debit note are created when the salary is actually paid. */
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

  // The salary cost is recognised in the payroll journal above. The per-payslip
  // expense document and debit note are created when the salary is actually paid
  // (see markPayslipPaid), for the amount that was paid, so nothing is duplicated
  // here and approval never books a payment that has not happened.

  return {}
}

/**
 * Book the salary expense document + debit note for an amount that was actually paid.
 * Idempotent: a payment never produces a second expense/debit note.
 */
async function createPayrollExpenseAndDebitNote(params: {
  companyId: string
  employeeId?: string | null
  paymentId?: string | null
  amountPaid: number
  userId: string
  isAdvance?: boolean
  sourcePayslipId?: string | null
  description?: string
  /** When set, link the debit note to this existing expense instead of creating a new one. */
  expenseId?: string
}): Promise<{ expenseId?: string | null; skipped: boolean }> {
  const { companyId, employeeId, paymentId, amountPaid, userId, isAdvance = false, sourcePayslipId, description, expenseId } = params
  const amount = round(amountPaid)
  if (!(amount > 0)) return { expenseId: null, skipped: true }

  if (paymentId) {
    const { data: existing } = await supabase
      .from('debit_notes')
      .select('id')
      .eq('company_id', companyId)
      .eq('payment_id', paymentId)
      .maybeSingle()
    if (existing) return { expenseId: expenseId || null, skipped: true }
  }

  let targetExpenseId = expenseId || null

  if (!targetExpenseId) {
    const expenseNumber = await nextDocumentNumber(companyId, 'expense')
    const { data: expense } = await supabase
      .from('expenses')
      .insert({
        company_id: companyId,
        expense_number: expenseNumber,
        expense_date: new Date().toISOString().slice(0, 10),
        category: 'salaries',
        description: description || `Salary payment${isAdvance ? ' (advance for next period)' : ''}`,
        amount,
        items: [{ name: isAdvance ? 'Advance salary' : 'Net salary', quantity: 1, unit_price: amount, amount }],
        payee_name: 'Payroll',
        status: 'approved',
        outstanding_amount: amount,
        paid_amount: 0,
        currency: 'UGX',
        created_by: userId,
        updated_by: userId,
        subtotal: amount,
        tax_amount: 0,
        tax_mode: 'exclusive',
        tax_rate: 0,
        others: [],
        others_total: 0,
        discount_type: 'none',
        discount_value: 0,
        discount_amount: 0,
        discount_code: null,
        notes: `Auto-generated from payroll payment${isAdvance ? ' (advance)' : ''}${sourcePayslipId ? ` for payslip ${sourcePayslipId}` : ''}`,
      })
      .select('id, expense_number')
      .single()

    if (expense) targetExpenseId = expense.id
  }

  if (targetExpenseId) {
    const debitNumber = await nextDocumentNumber(companyId, 'debit_note')
    await supabase
      .from('debit_notes')
      .insert({
        company_id: companyId,
        receipt_number: debitNumber,
        debit_note_number: debitNumber,
        debit_date: new Date().toISOString().slice(0, 10),
        amount,
        reason: description || `Salary settlement${isAdvance ? ' (advance for next period)' : ''}`,
        created_by: userId,
        status: 'paid',
        currency: 'UGX',
        payment_method: 'bank_transfer',
        balance_after: 0,
        expense_id: targetExpenseId,
        vendor_id: null,
        payee_name: 'Payroll',
        payee_email: null,
        payee_phone: null,
        payment_id: paymentId || null,
        metadata: {
          source: isAdvance ? 'payroll_advance' : 'payslip_payment',
          payslip_id: sourcePayslipId || null,
          employee_id: employeeId || null,
          advance: isAdvance,
          ...(paymentId ? { payment_id: paymentId } : {}),
        },
      })
  }

  return { expenseId: targetExpenseId, skipped: false }
}

/** Mark one payslip paid once its disbursement succeeds; post the cash movement. */
export async function markPayslipPaid(params: {
  recordId: string
  paymentId?: string
  amountPaid?: number
  userId: string
  /** The full salary breakdown for the debit-voucher PDF (earnings + deductions). */
  breakdown?: Array<{ label: string; amount: number }>
}): Promise<void> {
  const { data: rec } = await supabase.from('payroll_records').select('*').eq('id', params.recordId).single()
  if (!rec) return

  const netSalary = Number(rec.net_salary || 0)
  const amountPaid = round(Number(params.amountPaid || netSalary))
  // Payment of the current period happens once: part or full, it is done.
  const status = amountPaid >= netSalary ? 'paid' : 'partial'

  await supabase
    .from('payroll_records')
    .update({ status, payment_id: params.paymentId || null, paid_at: new Date().toISOString() })
    .eq('id', params.recordId)

  await postEntry({
    companyId: rec.company_id,
    memo: `Salary paid (payslip ${rec.id.slice(0, 8)})`,
    sourceModule: 'payslip',
    sourceId: params.recordId,
    lines: [
      { account_code: '2400', debit: amountPaid, memo: 'Clear net salary payable' },
      { account_code: '1000', credit: amountPaid, memo: 'Cash disbursed' },
    ],
    createdBy: params.userId,
  })

  // Prefer the salary expense created by the monthly cron (one expense per
  // payslip). If none exists yet, fall back to creating one here so the debit
  // note always has an expense to settle.
  let expenseId: string | null = null
  const { data: existing } = await supabase
    .from('expenses')
    .select('id, expense_number, amount, outstanding_amount, paid_amount')
    .eq('payroll_record_id', rec.id)
    .maybeSingle()

  if (existing) {
    expenseId = existing.id
    const paidTotal = round(Number(existing.paid_amount || 0) + amountPaid)
    const total = Number(existing.amount || 0)
    const outstanding = round(Math.max(0, total - paidTotal))
    const expenseStatus = outstanding <= 0 ? 'paid' : 'partial'
    await supabase
      .from('expenses')
      .update({
        paid_amount: paidTotal,
        outstanding_amount: outstanding,
        status: expenseStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
  }

  await createPayrollExpenseAndDebitNote({
    companyId: rec.company_id,
    employeeId: rec.employee_id,
    paymentId: params.paymentId || null,
    amountPaid,
    userId: params.userId,
    isAdvance: false,
    sourcePayslipId: rec.id,
    description: `Salary settlement for payslip ${rec.id.slice(0, 8)}`,
    expenseId: expenseId || undefined,
  })

  // Notify the employee (WhatsApp + email) with the debit voucher PDF attached.
  await notifyEmployeePaid({
    companyId: rec.company_id,
    employeeId: rec.employee_id,
    paymentId: params.paymentId || null,
    amountPaid,
    breakdown: params.breakdown,
    periodStart: rec.payroll_period_start,
    periodEnd: rec.payroll_period_end,
    userId: params.userId,
  })
}

/** Mark the current period's payslip for an employee as paid.
 *
 * The current period is paid once (part or full salary). If that period has
 * already been settled, this payment is treated as an advance for the next
 * period and still books an expense + debit note for the amount paid.
 */
export async function markPayslipPaidByEmployee(params: {
  companyId: string
  employeeId: string
  paymentId?: string
  amountPaid?: number
  userId: string
}): Promise<{ paidCurrentPeriod: boolean; isAdvance: boolean }> {
  const { data: latest } = await supabase
    .from('payroll_records')
    .select('id, employee_id, company_id, net_salary, status, payment_id, payroll_period_start, payroll_period_end')
    .eq('company_id', params.companyId)
    .eq('employee_id', params.employeeId)
    .order('payroll_period_start', { ascending: false })
    .limit(1)
    .maybeSingle()

  const amountPaid = round(Number(params.amountPaid || 0))
  const isThisPayment = Boolean(params.paymentId) && latest?.payment_id === params.paymentId

  if (!latest) {
    // No payslip on record for this employee: the payment is an advance.
    await createPayrollExpenseAndDebitNote({
      companyId: params.companyId,
      employeeId: params.employeeId,
      paymentId: params.paymentId || null,
      amountPaid,
      userId: params.userId,
      isAdvance: true,
      description: 'Advance salary payment (next period)',
    })
    return { paidCurrentPeriod: false, isAdvance: true }
  }

  if (latest.status === 'draft') {
    // Current period has never been paid: pay it once (part or full).
    await markPayslipPaid({
      recordId: latest.id,
      paymentId: params.paymentId,
      amountPaid,
      userId: params.userId,
      breakdown: await buildSalaryBreakdownForPayslip(latest),
    })
    return { paidCurrentPeriod: true, isAdvance: false }
  }

  if (isThisPayment) {
    // The settlement trigger just marked this period paid for this very
    // payment. Clear the liability and book the expense/debit note for the
    // amount actually paid.
    await markPayslipPaid({
      recordId: latest.id,
      paymentId: params.paymentId,
      amountPaid,
      userId: params.userId,
      breakdown: await buildSalaryBreakdownForPayslip(latest),
    })
    return { paidCurrentPeriod: true, isAdvance: false }
  }

  // A previous payment already settled the current period: this is an advance
  // for the next period. Book the expense/debit note for the amount paid.
  await createPayrollExpenseAndDebitNote({
    companyId: latest.company_id,
    employeeId: latest.employee_id,
    paymentId: params.paymentId || null,
    amountPaid,
    userId: params.userId,
    isAdvance: true,
    sourcePayslipId: latest.id,
    description: `Advance salary payment for payslip ${latest.id.slice(0, 8)} (next period)`,
  })
  return { paidCurrentPeriod: false, isAdvance: true }
}

/** Build the earnings/deductions breakdown for a payslip row. */
async function buildSalaryBreakdownForPayslip(payslip: {
  company_id: string
  employee_id: string
  gross_salary: number
  nssf_contribution: number
  paye_tax: number
  net_salary: number
}): Promise<Array<{ label: string; amount: number }>> {
  const { earnings, deductions } = await getEmployeeSalaryBreakdown({
    companyId: payslip.company_id,
    employeeId: payslip.employee_id,
    payslip: {
      gross_salary: payslip.gross_salary,
      nssf_contribution: payslip.nssf_contribution,
      paye_tax: payslip.paye_tax,
      net_salary: payslip.net_salary,
    },
  })
  return [
    ...earnings.map((e) => ({ label: e.label, amount: e.amount })),
    ...deductions.map((d) => ({ label: d.label, amount: -d.amount })),
  ]
}

/**
 * Build the full salary breakdown for an employee's payslip from their current
 * salary structure and the payslip's tax figures. Returns earnings and
 * deductions arrays used by the expense document and the debit-voucher PDF.
 */
async function getEmployeeSalaryBreakdown(params: {
  companyId: string
  employeeId: string
  payslip: { gross_salary: number; nssf_contribution: number; paye_tax: number; net_salary: number }
}): Promise<{
  earnings: Array<{ label: string; amount: number }>
  deductions: Array<{ label: string; amount: number }>
  net: number
}> {
  const { companyId, employeeId, payslip } = params
  const { data: structure } = await supabase
    .from('salary_structures')
    .select('basic_salary, housing_allowance, transport_allowance, medical_allowance, other_allowances, other_deductions')
    .eq('company_id', companyId)
    .eq('employee_id', employeeId)
    .eq('is_current', true)
    .maybeSingle()

  const s = structure || {}
  const otherAllowances = s.other_allowances && typeof s.other_allowances === 'object'
    ? Object.values(s.other_allowances as Record<string, number>).reduce((sum, v) => sum + Number(v || 0), 0)
    : 0
  const otherDeductions = s.other_deductions && typeof s.other_deductions === 'object'
    ? Object.values(s.other_deductions as Record<string, number>).reduce((sum, v) => sum + Number(v || 0), 0)
    : 0

  const basic = Number(s.basic_salary || 0)
  const housing = Number(s.housing_allowance || 0)
  const transport = Number(s.transport_allowance || 0)
  const medical = Number(s.medical_allowance || 0)
  const nssf = Number(payslip.nssf_contribution || 0)
  const paye = Number(payslip.paye_tax || 0)

  const earnings: Array<{ label: string; amount: number }> = []
  if (basic > 0) earnings.push({ label: 'Basic Salary', amount: basic })
  if (housing > 0) earnings.push({ label: 'Housing Allowance', amount: housing })
  if (transport > 0) earnings.push({ label: 'Transport Allowance', amount: transport })
  if (medical > 0) earnings.push({ label: 'Medical Allowance', amount: medical })
  if (otherAllowances > 0) earnings.push({ label: 'Other Allowances', amount: otherAllowances })

  const deductions: Array<{ label: string; amount: number }> = []
  if (nssf > 0) deductions.push({ label: 'NSSF (Employee 5%)', amount: nssf })
  if (paye > 0) deductions.push({ label: 'PAYE Tax', amount: paye })
  if (otherDeductions > 0) deductions.push({ label: 'Other Deductions', amount: otherDeductions })

  return { earnings, deductions, net: Number(payslip.net_salary || 0) }
}

/**
 * Create the salary expense for a paid payslip with a full breakdown of
 * allowances and tax deductions. Called by the start-of-month cron so each
 * paid salary becomes an expense that can later be settled by a debit note.
 * Idempotent: returns the existing expense if one already covers this payslip.
 */
export async function createSalaryExpense(params: {
  companyId: string
  employeeId: string
  periodStart: string
  periodEnd: string
  userId: string
}): Promise<{ expenseId?: string | null; created: boolean; skipped: boolean }> {
  const { companyId, employeeId, periodStart, periodEnd, userId } = params

  const { data: rec } = await supabase
    .from('payroll_records')
    .select('id, employee_id, company_id, gross_salary, nssf_contribution, taxable_amount, paye_tax, net_salary, status')
    .eq('company_id', companyId)
    .eq('employee_id', employeeId)
    .eq('payroll_period_start', periodStart)
    .eq('payroll_period_end', periodEnd)
    .maybeSingle()

  if (!rec || (rec.status !== 'paid' && rec.status !== 'partial')) {
    return { expenseId: null, created: false, skipped: true }
  }

  // Idempotent: an expense already exists for this payslip.
  const { data: existing } = await supabase
    .from('expenses')
    .select('id')
    .eq('payroll_record_id', rec.id)
    .maybeSingle()
  if (existing) return { expenseId: existing.id, created: false, skipped: true }

  const { earnings, deductions, net } = await getEmployeeSalaryBreakdown({ companyId, employeeId, payslip: rec })

  const expenseNumber = await nextDocumentNumber(companyId, 'expense')
  const items = [
    ...earnings.map((e) => ({ name: e.label, quantity: 1, unit_price: e.amount, amount: e.amount })),
    ...deductions.map((d) => ({ name: d.label, quantity: 1, unit_price: -d.amount, amount: -d.amount })),
    { name: 'Net Salary', quantity: 1, unit_price: net, amount: net },
  ]

  const { data: expense } = await supabase
    .from('expenses')
    .insert({
      company_id: companyId,
      expense_number: expenseNumber,
      expense_date: periodEnd,
      category: 'salaries',
      description: `Salary expense ${periodStart} to ${periodEnd}`,
      amount: net,
      items,
      payee_name: 'Payroll',
      status: 'approved',
      outstanding_amount: net,
      paid_amount: 0,
      currency: 'UGX',
      payroll_record_id: rec.id,
      created_by: userId,
      updated_by: userId,
      subtotal: net,
      tax_amount: 0,
      tax_mode: 'exclusive',
      tax_rate: 0,
      others: [],
      others_total: 0,
      discount_type: 'none',
      discount_value: 0,
      discount_amount: 0,
      discount_code: null,
      notes: `Auto-generated by monthly salary-expense cron for payslip ${rec.id}`,
    })
    .select('id, expense_number')
    .single()

  // Notify the company that the salary expense is ready to be settled.
  try {
    const { data: company } = await supabase
      .from('companies')
      .select('name')
      .eq('id', companyId)
      .maybeSingle()
    await notifyEvent({
      event: 'payroll.expense',
      companyId,
      dedupeKey: `payroll.expense:${companyId}:${employeeId}:${periodStart}`,
      subject: `Salary expense ready: ${employeeId}`,
      html: `
        <p>Hello,</p>
        <p>The salary expense for <strong>${rec.employee_id}</strong> (${periodStart} to ${periodEnd}) has been created and is ready to be settled.</p>
        <table>
          <tr><td style="padding:6px 0;color:#94a3b8;font-size:13px">Expense no.</td><td style="padding:6px 0;text-align:right;font-size:13px">${expenseNumber}</td></tr>
          <tr><td style="padding:6px 0;color:#94a3b8;font-size:13px">Net salary</td><td style="padding:6px 0;text-align:right;font-size:13px"><strong>UGX ${net.toLocaleString()}</strong></td></tr>
        </table>
        <p>Pay the employee to generate the debit-note voucher.</p>
      `,
      text: `Salary expense ready for ${rec.employee_id} (${periodStart} to ${periodEnd}). Net salary: UGX ${net.toLocaleString()}. Expense no. ${expenseNumber}.`,
      notifyCompanyAdmins: true,
      subjectType: 'expense',
      subjectId: expense?.id || null,
    })
  } catch (e) {
    console.error('[payroll] expense notification failed', e)
  }

  return { expenseId: expense?.id || null, created: true, skipped: false }
}

/**
 * Notify the employee (WhatsApp + email) that they've been paid, with the
 * debit-voucher PDF attached and a full earnings/deductions breakdown.
 */
async function notifyEmployeePaid(params: {
  companyId: string
  employeeId: string
  paymentId?: string | null
  amountPaid: number
  breakdown?: Array<{ label: string; amount: number }>
  periodStart: string
  periodEnd: string
  userId: string
}): Promise<void> {
  const { companyId, employeeId, paymentId, amountPaid, breakdown, periodStart, periodEnd, userId } = params

  const { data: emp } = await supabase
    .from('company_employees')
    .select('id, users(full_name, email, phone), nssf_exempt, paye_exempt')
    .eq('id', employeeId)
    .eq('company_id', companyId)
    .maybeSingle()
  if (!emp) return

  const user = (emp as any).users || {}
  const name = user.full_name || 'Employee'
  const period = `${periodStart} to ${periodEnd}`

  const { data: company } = await supabase
    .from('companies')
    .select('name')
    .eq('id', companyId)
    .maybeSingle()
  const companyName = (company as any)?.name || 'Jackisa Office'

  const earnings = (breakdown || []).filter((b) => b.amount > 0)
  const deductions = (breakdown || []).filter((b) => b.amount < 0).map((b) => ({ label: b.label, amount: Math.abs(b.amount) }))

  const earningRows = earnings.map((e) => `<tr><td style="padding:4px 0">${e.label}</td><td style="padding:4px 0;text-align:right">UGX ${e.amount.toLocaleString()}</td></tr>`).join('')
  const deductionRows = deductions.map((d) => `<tr><td style="padding:4px 0">${d.label}</td><td style="padding:4px 0;text-align:right">-UGX ${d.amount.toLocaleString()}</td></tr>`).join('')

  const emailHtml = `
    <p>Hello ${name},</p>
    <p>Your salary for <strong>${period}</strong> has been paid.</p>
    <table style="width:100%;border-collapse:collapse;margin:12px 0">
      ${earningRows ? `<tr><td colspan="2" style="padding:6px 0;color:#94a3b8;font-size:13px;border-bottom:1px solid #e2e8f0">Earnings</td></tr>${earningRows}` : ''}
      ${deductionRows ? `<tr><td colspan="2" style="padding:6px 0;color:#94a3b8;font-size:13px;border-bottom:1px solid #e2e8f0">Deductions</td></tr>${deductionRows}` : ''}
      <tr><td style="padding:6px 0;color:#94a3b8;font-size:13px"><strong>Amount paid</strong></td><td style="padding:6px 0;text-align:right;font-size:13px"><strong>UGX ${amountPaid.toLocaleString()}</strong></td></tr>
    </table>
    <p>The debit-note voucher is attached to this email and WhatsApp message.</p>
  `
  const emailText = `Hello ${name}, your salary for ${period} has been paid. Amount paid: UGX ${amountPaid.toLocaleString()}. The debit-note voucher is attached.`

  const document: any = {
    kind: 'debit_note',
    eyebrow: 'Payroll',
    title: 'Debit Note Voucher',
    subtitle: `${period} · ${name}`,
    status: 'Paid',
    status_tone: 'pass',
    filename: `debit-note-${periodStart}-${employeeId.slice(0, 8)}.pdf`,
    parties: [
      { label: 'Employer', lines: [companyName] },
      { label: 'Employee', lines: [name] },
    ],
    meta: [['Period', period], ['Amount paid', `UGX ${amountPaid.toLocaleString()}`]],
    tables: [{
      title: 'Salary Breakdown',
      columns: [{ label: 'Item' }, { label: 'Amount', align: 'right' }],
      rows: [
        ...earnings.map((e) => [e.label, `UGX ${e.amount.toLocaleString()}`]),
        ...deductions.map((d) => [`- ${d.label}`, `-UGX ${d.amount.toLocaleString()}`]),
        [{ text: 'Amount Paid', strong: true }, { text: `UGX ${amountPaid.toLocaleString()}`, strong: true }],
      ],
    }],
    totals: [{ label: 'Amount Paid', value: `UGX ${amountPaid.toLocaleString()}`, strong: true }],
    note: 'This debit-note voucher confirms your salary payment.',
  }

  try {
    await notifyEvent({
      event: 'payroll.paid',
      companyId,
      dedupeKey: `payroll.paid:${companyId}:${employeeId}:${periodStart}:${paymentId || 'manual'}`,
      subject: `Your salary for ${period} has been paid`,
      html: emailHtml,
      text: emailText,
      userIds: [user.id].filter(Boolean),
      document,
      subjectType: 'debit_note',
      subjectId: paymentId || null,
    })
  } catch (e) {
    console.error('[payroll] employee notification failed', e)
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100
}
